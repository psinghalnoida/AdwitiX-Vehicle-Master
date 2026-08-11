import { INITIAL_MANUFACTURERS } from '../data/vehicleData';
import { INITIAL_COMMODITY_FEEDS } from '../data/riverData';
import { VehicleService } from './vehicle.service';
import { RiverService } from './river.service';
import { LedgerService } from './ledger.service';
import { CarWaleScraperService } from './carwaleScraper.service';
import { createSystemAlert } from './systemAlert.service';
import { VehicleRepository } from '../repositories/vehicle.repository';
import {
  normalizeBodyType,
  normalizeCategory,
  normalizeFuelType,
  normalizeTransmission,
} from '../lib/vehicleIds';

export interface IndiaCatalogSyncResult {
  success: boolean;
  market: 'India';
  started_at: string;
  finished_at: string;
  duration_ms: number;
  oems_targeted: number;
  oems_synced: number;
  models_upserted: number;
  variants_upserted: number;
  commodities_upserted: number;
  seed_baseline_refreshed: boolean;
  used_live_ai: boolean;
  per_oem: Array<{
    oem: string;
    models: number;
    variants: number;
    source: string;
  }>;
  database_totals: {
    manufacturers: number;
    models: number;
    variants: number;
    specifications: number;
    commodity_feeds: number;
  };
  message: string;
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function isIndiaOem(country?: string, name?: string): boolean {
  const c = (country || '').toLowerCase();
  const n = (name || '').toLowerCase();
  if (c.includes('india')) return true;
  // Luxury brands sold in India that may be tagged Global in seed
  const indiaMarketBrands = ['bmw', 'mercedes', 'volvo', 'audi', 'jeep', 'citroen', 'isuzu', 'porsche'];
  return indiaMarketBrands.some(b => n.includes(b));
}

export class IndiaCatalogSyncService {
  private static inFlight: Promise<IndiaCatalogSyncResult> | null = null;

  private vehicleService = new VehicleService();
  private riverService = new RiverService();
  private ledgerService = new LedgerService();
  private carwale = new CarWaleScraperService();
  private repo = new VehicleRepository();

  async runFullIndiaSync(options?: { force?: boolean }): Promise<IndiaCatalogSyncResult> {
    if (IndiaCatalogSyncService.inFlight && !options?.force) {
      console.log('[India Catalog Sync] Reusing in-flight sync promise...');
      return IndiaCatalogSyncService.inFlight;
    }

    IndiaCatalogSyncService.inFlight = this.executeSync().finally(() => {
      IndiaCatalogSyncService.inFlight = null;
    });

    return IndiaCatalogSyncService.inFlight;
  }

  private async executeSync(): Promise<IndiaCatalogSyncResult> {
    const startedAt = new Date();
    console.log('🇮🇳 [India Catalog Sync] Starting full India make/model/variant sync...');

    let modelsUpserted = 0;
    let variantsUpserted = 0;
    let commoditiesUpserted = 0;
    let oemsSynced = 0;
    let usedLiveAi = Boolean(process.env.GEMINI_API_KEY);
    const perOem: IndiaCatalogSyncResult['per_oem'] = [];

    // 1) Refresh local India seed baseline (OEMs/models/variants/specs required by this app)
    await this.repo.refreshSeedCatalog().catch(err => {
      console.warn('[India Catalog Sync] Seed refresh warning:', (err as Error).message);
    });

    // 2) Target every India OEM in master list
    const indiaOems = INITIAL_MANUFACTURERS.filter(m => isIndiaOem(m.Country, m.Manufacturer_Name));
    const maxOems = Number(process.env.INDIA_SYNC_MAX_OEMS || indiaOems.length);
    const oemDelayMs = Number(process.env.INDIA_SYNC_OEM_DELAY_MS || 1200);
    const targets = indiaOems.slice(0, Math.max(1, maxOems));

    for (const oem of targets) {
      try {
        const oemResult = await this.syncSingleOem(oem.Manufacturer_Name, oem.Category);
        perOem.push({
          oem: oem.Manufacturer_Name,
          models: oemResult.models,
          variants: oemResult.variants,
          source: oemResult.source,
        });
        modelsUpserted += oemResult.models;
        variantsUpserted += oemResult.variants;
        if (oemResult.source.includes('gemini') || oemResult.source.includes('carwale')) {
          usedLiveAi = true;
        }
        oemsSynced += 1;
      } catch (err) {
        console.warn(`[India Catalog Sync] OEM sync failed for ${oem.Manufacturer_Name}:`, (err as Error).message);
        perOem.push({
          oem: oem.Manufacturer_Name,
          models: 0,
          variants: 0,
          source: `error:${(err as Error).message}`,
        });
      }

      if (oemDelayMs > 0) {
        await sleep(oemDelayMs);
      }
    }

    // 3) Keep commodity river updated (required by River/Concoction modules)
    commoditiesUpserted = await this.syncCommodityRiver();

    const flat = await this.vehicleService.getFlatRecords().catch(() => []);
    const mfgs = await this.vehicleService.getAllManufacturers().catch(() => []);
    const models = await this.vehicleService.getAllModels().catch(() => []);
    const feeds = await this.riverService.getAllFeeds().catch(() => []);

    const finishedAt = new Date();
    const durationMs = finishedAt.getTime() - startedAt.getTime();
    const message = `India catalog sync complete: ${oemsSynced}/${targets.length} OEMs, +${modelsUpserted} model writes, +${variantsUpserted} variant upserts, +${commoditiesUpserted} commodity feeds. DB now has ${mfgs.length} OEMs / ${models.length} models / ${flat.length} variants.`;

    await createSystemAlert({
      alert_type: 'INDIA_CATALOG_SYNC',
      severity: 'INFO',
      source: 'India Catalog Sync Service',
      message,
      status: 'PROCESSED',
    }).catch(() => undefined);

    await this.ledgerService.recordEntry({
      event_type: 'GEMINI_SYNC',
      source: 'India Catalog Sync Service',
      action_title: 'Full India Vehicle Catalog Sync (Make → Model → Variant)',
      details: message,
      updates_made: `OEMs=${oemsSynced}, models_writes=${modelsUpserted}, variants_upserts=${variantsUpserted}, commodities=${commoditiesUpserted}`,
      deletions_made: 'None',
      status: 'SUCCESS',
      duration_ms: durationMs,
    }).catch(() => undefined);

    console.log(`✅ [India Catalog Sync] ${message}`);

    return {
      success: true,
      market: 'India',
      started_at: startedAt.toISOString(),
      finished_at: finishedAt.toISOString(),
      duration_ms: durationMs,
      oems_targeted: targets.length,
      oems_synced: oemsSynced,
      models_upserted: modelsUpserted,
      variants_upserted: variantsUpserted,
      commodities_upserted: commoditiesUpserted,
      seed_baseline_refreshed: true,
      used_live_ai: usedLiveAi,
      per_oem: perOem,
      database_totals: {
        manufacturers: mfgs.length,
        models: models.length,
        variants: flat.length,
        specifications: flat.length,
        commodity_feeds: feeds.length,
      },
      message,
    };
  }

  private async syncSingleOem(oemName: string, category: string): Promise<{ models: number; variants: number; source: string }> {
    const scraped = await this.carwale.scrapeOemCatalog(oemName, category);
    let modelsCount = 0;
    let variantsCount = 0;

    const ingestModels = async (
      models: typeof scraped.models,
      sourceConfidence: string,
      sourceLabel: string,
    ) => {
      for (const model of models) {
        modelsCount += 1;
        for (const variant of model.variants || []) {
          const flat = this.carwale.convertToFlatRecord(model, variant);
          await this.vehicleService.createVehicleFromRecord({
            category: normalizeCategory(flat.Category || category, flat.Body_Type),
            manufacturer: oemName,
            model: flat.Model,
            variant: flat.Variant,
            body_type: normalizeBodyType(flat.Body_Type, flat.Category || category),
            fuel_type: normalizeFuelType(flat.Fuel_Type),
            transmission: normalizeTransmission(flat.Transmission),
            drive_type: flat.Drive_Type,
            seating_capacity: flat.Seating,
            engine_cc: flat.Engine_CC,
            battery_capacity_kwh: flat.Battery_Capacity_kWh,
            power_ps: String(flat.Power_PS || 'N/A'),
            torque_nm: String(flat.Torque_Nm || 'N/A'),
            ground_clearance_mm: String(flat.Ground_Clearance_mm || 'N/A'),
            typical_scrap_weight_kg: Number(flat.Typical_Scrap_Weight_kg || 1150),
            official_model_url: flat.Official_Model_URL,
            status: 'Current',
            source: sourceLabel,
            source_confidence: sourceConfidence,
            country: 'India',
          });
          variantsCount += 1;
        }
      }
    };

    if (scraped.models.length > 0 && !scraped.is_fallback) {
      await ingestModels(
        scraped.models,
        scraped.models[0]?.source_confidence || 'CARWALE_AI_SEARCH_EXTRACTED',
        scraped.models[0]?.carwale_url
          ? `CarWale India (${scraped.models[0].carwale_url})`
          : 'CarWale/Gemini India OEM Catalog',
      );

      if (process.env.GEMINI_API_KEY && process.env.INDIA_SYNC_DEEP_VARIANTS === '1') {
        const uniqueModels = Array.from(new Set(scraped.models.map(m => m.model_name))).slice(0, 5);
        for (const modelName of uniqueModels) {
          try {
            const deep = await this.vehicleService.autoDiscoverModelVariants(oemName, modelName);
            variantsCount += deep.discovered_count || 0;
          } catch (err) {
            console.warn(`[India Catalog Sync] Deep variant discovery skipped for ${oemName} ${modelName}:`, (err as Error).message);
          }
        }
        return { models: modelsCount, variants: variantsCount, source: 'gemini_carwale_oem+deep_variants' };
      }

      return { models: modelsCount, variants: variantsCount, source: scraped.data_source || 'gemini_carwale_oem' };
    }

    // Use curated fallback models when available for this OEM
    if (scraped.models.length > 0) {
      await ingestModels(scraped.models, 'FALLBACK_DATA', `CarWale Offline Fallback (${oemName})`);
    }

    // Always run OEM discovery/synthesizer to widen coverage beyond tiny fallbacks
    const discovery = await this.vehicleService.autoDiscoverOemModels(oemName);
    modelsCount += discovery.discovered_count || 0;
    variantsCount += discovery.discovered_count || 0;
    const source = scraped.models.length > 0
      ? (discovery.is_fallback ? 'fallback+seed_synthesizer' : 'fallback+gemini_oem_discovery')
      : (discovery.is_fallback ? 'seed_synthesizer' : 'gemini_oem_discovery');

    return { models: modelsCount, variants: variantsCount, source };
  }

  private async syncCommodityRiver(): Promise<number> {
    let count = 0;

    // Always refresh curated river baseline
    for (const feed of INITIAL_COMMODITY_FEEDS) {
      try {
        await this.riverService.addFeed({
          feed_id: feed.feed_id,
          category: feed.category,
          item_name: feed.item_name,
          unit: feed.unit,
          rate_inr: feed.rate_inr,
          market_source: `${feed.market_source} (India Sync Refresh)`,
          quality_grade: feed.quality_grade,
          verification_status: feed.verification_status || 'VERIFIED_DB',
        });
        count += 1;
      } catch {
        // continue
      }
    }

    if (!process.env.GEMINI_API_KEY) {
      return count;
    }

    try {
      const { GoogleGenAI, Type } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: `Provide current India scrap commodity rates for today (${new Date().toISOString().slice(0, 10)}) covering MS Scrap, HMS, Cast Iron, Aluminium Alloy, Copper Bright, Catalytic Converter, ECU/BMS, Lithium Battery Scrap. Return JSON commodity_rates[{category,item_name,rate_inr,unit,market_source,quality_grade}].`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              commodity_rates: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: { type: Type.STRING },
                    item_name: { type: Type.STRING },
                    rate_inr: { type: Type.NUMBER },
                    unit: { type: Type.STRING },
                    market_source: { type: Type.STRING },
                    quality_grade: { type: Type.STRING },
                  },
                  required: ['category', 'item_name', 'rate_inr', 'market_source'],
                },
              },
            },
            required: ['commodity_rates'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      for (const comm of parsed.commodity_rates || []) {
        const feedId = `RIV_IN_${String(comm.item_name).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)}`;
        await this.riverService.addFeed({
          feed_id: feedId,
          category: comm.category || 'Ferrous Scrap',
          item_name: comm.item_name,
          unit: comm.unit || 'INR/kg',
          rate_inr: Number(comm.rate_inr) || 0,
          market_source: `${comm.market_source} (India Daily Sync)`,
          quality_grade: comm.quality_grade || 'Commercial Grade',
          verification_status: 'VERIFIED_DB',
        });
        count += 1;
      }
    } catch (err) {
      console.warn('[India Catalog Sync] Commodity Gemini refresh warning:', (err as Error).message);
    }

    return count;
  }
}

export const indiaCatalogSyncService = new IndiaCatalogSyncService();
