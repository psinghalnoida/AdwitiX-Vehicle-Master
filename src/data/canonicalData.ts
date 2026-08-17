import { CanonicalVehicleIdentity, FlatVehicleRecord } from '../types';
import { normalizeBrandName } from '../utils/brandNormalizer';

export function sanitizeCanonicalToken(str: string): string {
  return (str || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function generateCanonicalId(
  oem: string,
  model: string,
  variant: string,
  fuel?: string,
  transmission?: string
): string {
  const oemClean = sanitizeCanonicalToken(oem);
  const modelClean = sanitizeCanonicalToken(model);
  const varClean = sanitizeCanonicalToken(variant);
  const fuelClean = fuel ? sanitizeCanonicalToken(fuel) : 'STD';
  const transClean = transmission ? sanitizeCanonicalToken(transmission) : 'STD';
  return `CVI_${oemClean}_${modelClean}_${varClean}_${fuelClean}_${transClean}`;
}

export function generateFingerprintHash(
  oem: string,
  model: string,
  variant: string,
  fuel: string,
  transmission: string
): string {
  return [oem, model, variant, fuel, transmission]
    .map(s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, ''))
    .join('|');
}

export function buildCanonicalFromFlatRecord(rec: FlatVehicleRecord): CanonicalVehicleIdentity {
  const oem = normalizeBrandName(rec.Manufacturer);
  const model = rec.Model;
  const variant = rec.Variant;
  const fuel = rec.Fuel_Type;
  const trans = rec.Transmission;
  const variantId = rec.Variant_ID || `VAR_${sanitizeCanonicalToken(oem)}_${sanitizeCanonicalToken(variant)}`;

  const canonicalId = rec.Canonical_Vehicle_ID || generateCanonicalId(oem, model, variant, fuel, trans);
  const canonicalName = `${oem} ${model} ${variant} (${fuel}, ${trans})`;
  const fingerprint = generateFingerprintHash(oem, model, variant, fuel, trans);

  let segmentCode = 'SEG-PV-STD';
  if (rec.Category === 'Commercial Vehicle') segmentCode = 'SEG-CV-HEAVY';
  else if (rec.Category === 'Two-Wheeler') segmentCode = 'SEG-2W-COMMUTER';

  return {
    canonical_vehicle_id: canonicalId,
    canonical_name: canonicalName,
    variant_id: variantId,
    manufacturer_name: oem,
    model_name: model,
    variant_name: variant,
    fuel_type: fuel,
    transmission: trans,
    body_type: rec.Body_Type,
    year_range: '2020-Present',
    segment_code: segmentCode,
    fingerprint_hash: fingerprint,
    status: 'ACTIVE',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function matchFreeTextToCanonicalIdentity(
  query: string,
  canonicalList: CanonicalVehicleIdentity[]
): { bestMatch: CanonicalVehicleIdentity | null; confidenceScore: number; matchDetails: string } {
  if (!query || !query.trim() || !canonicalList.length) {
    return { bestMatch: null, confidenceScore: 0, matchDetails: 'Empty query or empty canonical registry.' };
  }

  const queryTokens = query.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);

  let bestMatch: CanonicalVehicleIdentity | null = null;
  let highestScore = 0;

  for (const item of canonicalList) {
    const itemStr = `${item.manufacturer_name} ${item.model_name} ${item.variant_name} ${item.fuel_type} ${item.transmission} ${item.canonical_vehicle_id}`.toLowerCase();
    
    let matchedCount = 0;
    for (const token of queryTokens) {
      if (itemStr.includes(token)) {
        matchedCount++;
      }
    }

    const score = Math.round((matchedCount / queryTokens.length) * 100);
    if (score > highestScore) {
      highestScore = score;
      bestMatch = item;
    }
  }

  return {
    bestMatch,
    confidenceScore: highestScore,
    matchDetails: bestMatch
      ? `Matched ${Math.round((highestScore / 100) * queryTokens.length)} of ${queryTokens.length} search tokens against Canonical Vehicle Registry.`
      : 'No confident canonical match found.',
  };
}
