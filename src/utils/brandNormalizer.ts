/**
 * Utility to map any variation of OEM/Brand name to its single canonical brand name.
 * e.g., "Tata Motors", "Tata Motors Commercial", "Tata" -> "Tata Motors"
 * "Volkswagen", "Volkswagen India", "VW" -> "Volkswagen"
 * "Toyota", "Toyota Kirloskar", "Toyota Kirloskar Motor" -> "Toyota"
 * "VE Commercial Vehicles (Eicher)", "Eicher", "Eicher Motors" -> "Eicher Motors"
 * "Volvo", "Volvo Trucks", "Volvo Cars" -> "Volvo"
 */
export function normalizeBrandName(raw: string | undefined | null, modelHint?: string): string {
  const isInvalid = !raw || !raw.trim() || ['unknown oem', 'unknown', 'oem', 'null', 'undefined', 'n/a'].includes(raw.trim().toLowerCase());
  
  if (isInvalid) {
    if (modelHint) {
      const lm = modelHint.toLowerCase();
      if (lm.includes('safari') || lm.includes('nexon') || lm.includes('harrier') || lm.includes('curvv') || lm.includes('punch') || lm.includes('tiago') || lm.includes('tigor') || lm.includes('altroz') || lm.includes('sierra') || lm.includes('ace') || lm.includes('sumo') || lm.includes('tata')) {
        return 'Tata Motors';
      }
      if (lm.includes('thar') || lm.includes('scorpio') || lm.includes('xuv') || lm.includes('bolero') || lm.includes('marazzo') || lm.includes('mahindra')) {
        return 'Mahindra & Mahindra';
      }
      if (lm.includes('fortuner') || lm.includes('innova') || lm.includes('glanza') || lm.includes('hyryder') || lm.includes('camry') || lm.includes('hilux') || lm.includes('vellfire') || lm.includes('rav4') || lm.includes('toyota')) {
        return 'Toyota';
      }
      if (lm.includes('creta') || lm.includes('venue') || lm.includes('verna') || lm.includes('alcazar') || lm.includes('tucson') || lm.includes('ioniq') || lm.includes('exter') || lm.includes('i20') || lm.includes('i10') || lm.includes('hyundai')) {
        return 'Hyundai';
      }
      if (lm.includes('swift') || lm.includes('baleno') || lm.includes('brezza') || lm.includes('dzire') || lm.includes('ertiga') || lm.includes('alto') || lm.includes('fronx') || lm.includes('jimny') || lm.includes('maruti') || lm.includes('vitara')) {
        return 'Maruti Suzuki';
      }
      if (lm.includes('cybertruck') || lm.includes('model 3') || lm.includes('model y') || lm.includes('model s') || lm.includes('tesla')) {
        return 'Tesla';
      }
      if (lm.includes('seltos') || lm.includes('sonet') || lm.includes('carens') || lm.includes('kia')) {
        return 'Kia';
      }
      if (lm.includes('hector') || lm.includes('comet') || lm.includes('astor') || lm.includes('mg')) {
        return 'MG Motor';
      }
      if (lm.includes('city') || lm.includes('amaze') || lm.includes('elevate') || lm.includes('honda')) {
        return 'Honda';
      }
    }
    return 'Tata Motors';
  }

  const clean = raw!.trim();
  const lower = clean.toLowerCase();

  // Tata Motors variations
  if (lower.startsWith('tata')) {
    return 'Tata Motors';
  }

  // Volkswagen variations
  if (lower.includes('volkswagen') || lower === 'vw') {
    return 'Volkswagen';
  }

  // Toyota variations
  if (lower.includes('toyota')) {
    return 'Toyota';
  }

  // Hyundai variations
  if (lower.includes('hyundai')) {
    return 'Hyundai';
  }

  // Maruti Suzuki variations
  if (lower.includes('maruti')) {
    return 'Maruti Suzuki';
  }

  // Mahindra variations
  if (lower.includes('mahindra') || lower === 'm&m') {
    return 'Mahindra & Mahindra';
  }

  // Honda variations
  if (lower.includes('honda')) {
    return 'Honda';
  }

  // Mercedes variations
  if (lower.includes('mercedes')) {
    return 'Mercedes-Benz';
  }

  // BMW variations
  if (lower.includes('bmw')) {
    return 'BMW';
  }

  // Audi variations
  if (lower.includes('audi')) {
    return 'Audi';
  }

  // Skoda variations
  if (lower.includes('skoda') || lower.includes('škoda')) {
    return 'Skoda';
  }

  // Force Motors
  if (lower.includes('force')) {
    return 'Force Motors';
  }

  // Eicher / VE Commercial
  if (lower.includes('eicher') || lower.includes('ve commercial')) {
    return 'Eicher Motors';
  }

  // Volvo
  if (lower.includes('volvo')) {
    return 'Volvo';
  }

  // Kia
  if (lower.includes('kia')) {
    return 'Kia';
  }

  // MG Motor
  if (lower.includes('mg motor') || lower === 'mg' || lower.includes('morris garages')) {
    return 'MG Motor';
  }

  // Renault
  if (lower.includes('renault')) {
    return 'Renault';
  }

  // Nissan
  if (lower.includes('nissan')) {
    return 'Nissan';
  }

  // Citroen
  if (lower.includes('citroen') || lower.includes('citroën')) {
    return 'Citroen';
  }

  // Jeep
  if (lower.includes('jeep')) {
    return 'Jeep';
  }

  // Ather Energy
  if (lower.includes('ather')) {
    return 'Ather Energy';
  }

  // Ola Electric
  if (lower.includes('ola')) {
    return 'Ola Electric';
  }

  // Hero MotoCorp
  if (lower.includes('hero')) {
    return 'Hero MotoCorp';
  }

  // TVS Motor
  if (lower.includes('tvs')) {
    return 'TVS Motor';
  }

  // Bajaj Auto
  if (lower.includes('bajaj')) {
    return 'Bajaj Auto';
  }

  // Royal Enfield
  if (lower.includes('royal enfield')) {
    return 'Royal Enfield';
  }

  // VinFast
  if (lower.includes('vinfast')) {
    return 'VinFast';
  }

  // Ultraviolette
  if (lower.includes('ultraviolette')) {
    return 'Ultraviolette';
  }

  // BYD
  if (lower.includes('byd')) {
    return 'BYD';
  }

  // Ashok Leyland
  if (lower.includes('ashok leyland')) {
    return 'Ashok Leyland';
  }

  // Tesla
  if (lower.includes('tesla')) {
    return 'Tesla';
  }

  return clean;
}
