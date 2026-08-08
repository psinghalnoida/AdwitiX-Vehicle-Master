// Real daily extraction job — replaces the hardcoded mock previously served
// by POST /api/scheduler/daily-scan. Run via `npm run extract:daily`, or the
// daily-extract GitHub Actions workflow (scheduled + manually dispatchable).
//
// For each target in scripts/extractionTargets.ts:
//   1. Fetch the source page.
//   2. Hash its extracted text and compare against the last known hash
//      (stored in extraction_sources) — skip the AI call entirely if nothing
//      changed, so daily runs don't re-spend API quota on static pages.
//   3. On a first-seen or changed page, ask Gemini to parse it into a
//      structured vehicle record.
//   4. Upsert the result into MySQL and log the outcome to system_alerts.
//
// Requires GEMINI_API_KEY, DB_HOST, DB_USER, DB_NAME env vars (DB_PASSWORD,
// DB_PORT, DB_SSL_CA optional depending on your MySQL host).

import 'dotenv/config';
import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { isDbEnabled, closePool } from '../src/db';
import {
  upsertFlatRecord,
  getExtractionSourceState,
  recordExtractionCheck,
  insertSystemAlert,
} from '../src/repository';
import { htmlToText } from '../src/htmlText';
import { EXTRACTION_TARGETS } from './extractionTargets';
import { FlatVehicleRecord, VehicleCategory } from '../src/types';

const EXTRACTION_SYSTEM_INSTRUCTION = `You are an automotive data extraction engine for ADWITIX Vehicle Intelligence.
Given raw text from a public reference page about a specific vehicle model, extract ONE canonical representative
variant record as strict JSON matching the provided schema. If a field is genuinely not present in the source text,
use "N/A" (or a reasonable numeric default for Seating). Do not invent precise numbers that aren't in the source —
prefer "N/A" over a guess. Category must be exactly one of: "Passenger Vehicle", "Commercial Vehicle", "Two-Wheeler".`;

const RECORD_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    Manufacturer: { type: Type.STRING },
    Model: { type: Type.STRING },
    Variant: { type: Type.STRING },
    Category: { type: Type.STRING },
    Body_Type: { type: Type.STRING },
    Fuel_Type: { type: Type.STRING },
    Engine_CC: { type: Type.STRING },
    Battery_Capacity_kWh: { type: Type.STRING },
    Transmission: { type: Type.STRING },
    Drive_Type: { type: Type.STRING },
    Seating: { type: Type.NUMBER },
    Power_PS: { type: Type.STRING },
    Torque_Nm: { type: Type.STRING },
    Ground_Clearance_mm: { type: Type.STRING },
    Payload_Capacity_kg: { type: Type.STRING },
    Engine_Type: { type: Type.STRING },
    Gearbox: { type: Type.STRING },
    Airbags_Count: { type: Type.STRING },
    Typical_Scrap_Weight_kg: { type: Type.STRING },
    Major_Assemblies: { type: Type.STRING },
    High_Value_Parts: { type: Type.STRING },
    Known_Salvage_Demand: { type: Type.STRING },
  },
};

async function fetchPageText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'ADWITIX-Vehicle-Master-Extractor/1.0 (+https://github.com/psinghalnoida/AdwitiX-Vehicle-Master)' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  const html = await res.text();
  return htmlToText(html);
}

async function extractWithGemini(ai: GoogleGenAI, pageText: string, target: { manufacturerHint: string; modelHint: string; categoryHint: string }) {
  const prompt = `Source hint: Manufacturer="${target.manufacturerHint}", Model="${target.modelHint}", Category="${target.categoryHint}".

Page text:
${pageText}`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: prompt,
    config: {
      systemInstruction: EXTRACTION_SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: RECORD_SCHEMA,
    },
  });

  return JSON.parse(response.text || '{}');
}

async function main() {
  if (!isDbEnabled()) {
    console.error('DB_HOST is not set — refusing to run against no database. Set DB_HOST/DB_USER/DB_PASSWORD/DB_NAME.');
    process.exit(1);
  }
  if (!process.env.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is not set — the extraction step has nothing to parse pages with.');
    process.exit(1);
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const summary = { checked: 0, changed: 0, unchanged: 0, errors: 0 };

  for (const target of EXTRACTION_TARGETS) {
    summary.checked++;
    console.log(`\n[${target.manufacturerHint} ${target.modelHint}] ${target.url}`);
    try {
      const pageText = await fetchPageText(target.url);
      if (pageText.length < 200) {
        throw new Error(`Fetched page text too short (${pageText.length} chars) — likely blocked or JS-rendered content`);
      }

      const contentHash = crypto.createHash('sha256').update(pageText).digest('hex');
      const prior = await getExtractionSourceState(target.url);

      if (prior?.lastContentHash === contentHash) {
        console.log('  No change since last check — skipping AI parse.');
        await recordExtractionCheck(target.url, target.manufacturerHint, target.modelHint, contentHash, false, prior.lastVariantId);
        summary.unchanged++;
        continue;
      }

      console.log(prior ? '  Content changed — re-parsing with Gemini...' : '  First check for this source — parsing with Gemini...');
      const parsed = await extractWithGemini(ai, pageText, target);

      if (!parsed.Manufacturer || !parsed.Model) {
        throw new Error(`Gemini response missing required fields: ${JSON.stringify(parsed).slice(0, 200)}`);
      }

      const record: FlatVehicleRecord = {
        Manufacturer: parsed.Manufacturer || target.manufacturerHint,
        Model: parsed.Model || target.modelHint,
        Variant: parsed.Variant || 'Standard',
        Category: (parsed.Category as VehicleCategory) || target.categoryHint,
        Body_Type: parsed.Body_Type || 'Hatchback',
        Fuel_Type: parsed.Fuel_Type || 'Petrol',
        Engine_CC: parsed.Engine_CC || 'N/A',
        Battery_Capacity_kWh: parsed.Battery_Capacity_kWh || 'N/A',
        Transmission: parsed.Transmission || 'Manual',
        Drive_Type: parsed.Drive_Type || 'FWD',
        Seating: Number(parsed.Seating) || 5,
        Status: 'Current',
        Official_Model_URL: target.url,
        Source: `Automated Extraction (Gemini) from ${target.url}`,
        Power_PS: parsed.Power_PS,
        Torque_Nm: parsed.Torque_Nm,
        Ground_Clearance_mm: parsed.Ground_Clearance_mm,
        Payload_Capacity_kg: parsed.Payload_Capacity_kg,
        Engine_Type: parsed.Engine_Type,
        Gearbox: parsed.Gearbox,
        Airbags_Count: parsed.Airbags_Count,
        Typical_Scrap_Weight_kg: parsed.Typical_Scrap_Weight_kg,
        Major_Assemblies: parsed.Major_Assemblies,
        High_Value_Parts: parsed.High_Value_Parts,
        Known_Salvage_Demand: parsed.Known_Salvage_Demand,
      };

      const { variantId } = await upsertFlatRecord(record);
      await recordExtractionCheck(target.url, target.manufacturerHint, target.modelHint, contentHash, true, variantId);
      await insertSystemAlert(
        'DAILY_EXTRACTION',
        'INFO',
        target.url,
        `Extracted and upserted ${record.Manufacturer} ${record.Model} ${record.Variant} (variant_id=${variantId}).`
      );
      console.log(`  Upserted variant_id=${variantId}: ${record.Manufacturer} ${record.Model} ${record.Variant}`);
      summary.changed++;
    } catch (err: any) {
      console.error(`  ERROR: ${err.message}`);
      await insertSystemAlert('DAILY_EXTRACTION', 'CRITICAL', target.url, err.message).catch(logErr =>
        console.error('  (also failed to record alert:', logErr.message, ')')
      );
      summary.errors++;
    }
  }

  console.log('\n--- Daily extraction summary ---');
  console.log(summary);

  await closePool();
  if (summary.errors > 0 && summary.errors === summary.checked) {
    // Every single target failed — treat as a hard failure so CI goes red.
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Daily extraction crashed:', err);
  process.exit(1);
});
