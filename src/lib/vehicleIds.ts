/** Stable identity helpers for India catalog upserts (no timestamped IDs). */

export function slugifyId(value: string, maxLen = 16): string {
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, maxLen) || 'X';
}

/** Deterministic short hash for long natural keys. */
export function shortHash(input: string, length = 10): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).toUpperCase().padStart(length, '0').slice(0, length);
}

export function stableManufacturerId(manufacturerName: string): string {
  return `MFG_IN_${slugifyId(manufacturerName, 12)}`;
}

export function stableModelId(manufacturerName: string, modelName: string): string {
  const key = `${slugifyId(manufacturerName, 8)}_${slugifyId(modelName, 12)}`;
  return `MOD_IN_${key}`.slice(0, 48);
}

export function stableVariantId(
  manufacturerName: string,
  modelName: string,
  variantName: string,
  fuelType: string,
  transmission: string,
): string {
  const natural = [
    slugifyId(manufacturerName, 8),
    slugifyId(modelName, 10),
    slugifyId(variantName, 18),
    slugifyId(fuelType, 6),
    slugifyId(transmission, 6),
  ].join('_');

  if (natural.length <= 52) {
    return `VAR_IN_${natural}`;
  }

  return `VAR_IN_${slugifyId(manufacturerName, 6)}_${slugifyId(modelName, 8)}_${shortHash(natural, 12)}`;
}

export function estimateScrapWeightKg(params: {
  category?: string;
  bodyType?: string;
  fuelType?: string;
  seating?: number;
}): number {
  const category = (params.category || '').toLowerCase();
  const body = (params.bodyType || '').toLowerCase();
  const fuel = (params.fuelType || '').toLowerCase();
  const seats = params.seating || 5;

  if (category.includes('two') || body.includes('scooter') || body.includes('motorcycle')) {
    return fuel.includes('electric') ? 125 : 145;
  }
  if (category.includes('commercial') || body.includes('truck') || body.includes('bus')) {
    return seats >= 20 ? 6500 : 2800;
  }
  if (fuel.includes('electric') || fuel.includes('ev')) {
    if (body.includes('suv')) return 1750;
    if (body.includes('hatch')) return 1350;
    return 1600;
  }
  if (body.includes('suv') || body.includes('mpv') || body.includes('muv')) return 1450;
  if (body.includes('sedan')) return 1200;
  if (body.includes('hatch')) return 980;
  return 1150;
}

export function buildSalvageAttributes(params: {
  category?: string;
  bodyType?: string;
  fuelType?: string;
  transmission?: string;
  engineCc?: string;
  batteryKwh?: string;
}): {
  major_assemblies: string;
  high_value_parts: string;
  known_salvage_demand: string;
  ground_clearance_mm: string;
  payload_capacity_kg: string;
} {
  const category = (params.category || '').toLowerCase();
  const body = (params.bodyType || '').toLowerCase();
  const fuel = (params.fuelType || '').toLowerCase();
  const isEv = fuel.includes('electric') || fuel.includes('ev');
  const isTwoWheeler = category.includes('two') || body.includes('scooter') || body.includes('motorcycle');
  const isCv = category.includes('commercial') || body.includes('truck') || body.includes('bus');

  if (isTwoWheeler) {
    return {
      major_assemblies: isEv
        ? 'Frame, Hub Motor, Battery Pack, Controller, Suspension'
        : 'Frame, Engine, Gearbox, Exhaust, Suspension, Wiring Harness',
      high_value_parts: isEv
        ? 'Lithium Battery Pack, Controller ECU, Hub Motor'
        : 'Cylinder Head, ECU, Alloy Wheels, Exhaust Catalyst',
      known_salvage_demand: 'Medium',
      ground_clearance_mm: '165',
      payload_capacity_kg: 'N/A',
    };
  }

  if (isCv) {
    return {
      major_assemblies: 'Chassis Frame, Powertrain, Axles, Cabin, Wiring Harness, Exhaust Aftertreatment',
      high_value_parts: 'ECU, Turbocharger, Catalytic/DPF Assembly, Alternator, Alloy/Steel Wheels',
      known_salvage_demand: 'High',
      ground_clearance_mm: '220',
      payload_capacity_kg: body.includes('bus') ? 'N/A' : '3000',
    };
  }

  return {
    major_assemblies: isEv
      ? 'BIW Body Shell, Battery Pack, Drive Motor, Inverter, Suspension, Wiring Harness'
      : 'BIW Body Shell, Engine, Transmission, Exhaust, Suspension, Wiring Harness',
    high_value_parts: isEv
      ? 'Battery Pack, Drive Motor, BMS/ECU, Alloy Wheels, Infotainment Head Unit'
      : 'Catalytic Converter, ECU, Alloy Wheels, Alternator, Starter Motor, Infotainment Head Unit',
    known_salvage_demand: body.includes('suv') || isEv ? 'High' : 'Medium',
    ground_clearance_mm: body.includes('suv') ? '205' : body.includes('sedan') ? '170' : '185',
    payload_capacity_kg: 'N/A',
  };
}

export function normalizeFuelType(raw?: string): string {
  const v = (raw || '').toLowerCase();
  if (v.includes('hybrid')) return 'Hybrid';
  if (v.includes('electric') || v.includes('ev')) return 'Electric';
  if (v.includes('cng')) return 'CNG';
  if (v.includes('diesel')) return 'Diesel';
  if (v.includes('lng')) return 'LNG';
  if (v.includes('hydrogen')) return 'Hydrogen';
  return 'Petrol';
}

export function normalizeTransmission(raw?: string): string {
  const v = (raw || '').toLowerCase();
  if (v.includes('dca')) return 'DCA';
  if (v.includes('dct')) return 'DCT';
  if (v.includes('amt')) return 'AMT';
  if (v.includes('e-cvt') || v.includes('ecvt')) return 'e-CVT';
  if (v.includes('cvt')) return 'CVT (Automatic)';
  if (v.includes('auto') || v.includes('ivt') || v.includes('at')) return 'Automatic';
  if (v.includes('direct')) return 'Direct Drive';
  return 'Manual';
}

export function normalizeDriveType(raw?: string, category?: string, bodyType?: string): string {
  const v = (raw || '').toLowerCase();
  const cat = (category || '').toLowerCase();
  const body = (bodyType || '').toLowerCase();
  if (cat.includes('two') || body.includes('scooter') || body.includes('motorcycle')) {
    return v.includes('belt') ? '2WD (Belt Drive)' : '2WD (Rear Chain)';
  }
  if (v.includes('awd')) return 'AWD';
  if (v.includes('4wd') || v.includes('4x4')) return '4WD';
  if (v.includes('rwd') || v.includes('rear')) return 'RWD';
  if (v.includes('6x4')) return '6x4 Heavy';
  if (v.includes('8x4')) return '8x4 Heavy';
  if (v.includes('4x2')) return '4x2 Heavy';
  return 'FWD';
}

export function normalizeBodyType(raw?: string, category?: string): string {
  const v = (raw || '').toLowerCase();
  const cat = (category || '').toLowerCase();
  if (cat.includes('two')) {
    if (v.includes('scooter') && (v.includes('electric') || v.includes('ev'))) return 'Electric Scooter';
    if (v.includes('scooter')) return 'Scooter';
    if (v.includes('adventure')) return 'Adventure Tourer';
    if (v.includes('sport')) return 'Sports Motorcycle';
    if (v.includes('cruiser')) return 'Cruiser Motorcycle';
    return 'Motorcycle';
  }
  if (v.includes('hatch')) return 'Hatchback';
  if (v.includes('sedan')) return 'Sedan';
  if (v.includes('mpv') || v.includes('muv')) return 'MPV';
  if (v.includes('crossover')) return 'Crossover';
  if (v.includes('pickup')) return 'Pickup';
  if (v.includes('truck')) return 'Truck';
  if (v.includes('bus')) return 'Bus';
  if (v.includes('coupe') && v.includes('suv')) return 'SUV Coupe';
  if (v.includes('suv')) return 'SUV';
  if (cat.includes('commercial')) return 'LCV (Light Commercial)';
  return 'SUV';
}

export function normalizeCategory(raw?: string, bodyType?: string): string {
  const v = (raw || '').toLowerCase();
  const body = (bodyType || '').toLowerCase();
  if (v.includes('two') || body.includes('scooter') || body.includes('motorcycle')) return 'Two-Wheeler';
  if (v.includes('commercial') || body.includes('truck') || body.includes('bus') || body.includes('cargo')) {
    return 'Commercial Vehicle';
  }
  return 'Passenger Vehicle';
}
