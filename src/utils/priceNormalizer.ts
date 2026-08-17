/**
 * Comprehensive Automotive Pricing Utility
 * Standardizes parsing, normalizing, and formatting INR Ex-Showroom & Scrap Pool Prices across India.
 */

export function parseExShowroomPriceInr(val: any, fallback: number = 0): number {
  if (typeof val === 'number' && !isNaN(val) && val > 0) {
    // If it's a small decimal number accidentally passed as lakhs (e.g., 16.19 or 8.5)
    if (val > 0 && val < 300) {
      return Math.round(val * 100000);
    }
    return Math.round(val);
  }

  if (val === undefined || val === null) return fallback;

  const rawStr = String(val).trim();
  if (!rawStr || rawStr === 'N/A' || rawStr === 'null' || rawStr === 'undefined') {
    return fallback;
  }

  // Handle ranges like "₹ 7.99 - 15.80 Lakh" by taking the lower / primary value
  const primaryStr = rawStr.includes('-') ? rawStr.split('-')[0].trim() : rawStr;

  // 1. Crore matcher (e.g. "₹ 1.05 Crore", "2.5 Cr")
  const croreMatch = primaryStr.match(/([0-9]+(?:\.[0-9]+)?)\s*(?:cr(?:ore)?s?)/i) ||
                     rawStr.match(/([0-9]+(?:\.[0-9]+)?)\s*(?:cr(?:ore)?s?)/i);
  if (croreMatch) {
    const num = parseFloat(croreMatch[1]);
    if (!isNaN(num) && num > 0) {
      return Math.round(num * 10000000);
    }
  }

  // 2. Lakh matcher (e.g. "₹ 16.19 Lakh", "7.99 Lac", "₹ 5.99 Lakhs")
  const lakhMatch = primaryStr.match(/([0-9]+(?:\.[0-9]+)?)\s*(?:lakhs?|lacs?|\bl\b)/i) ||
                    rawStr.match(/([0-9]+(?:\.[0-9]+)?)\s*(?:lakhs?|lacs?|\bl\b)/i);
  if (lakhMatch) {
    const num = parseFloat(lakhMatch[1]);
    if (!isNaN(num) && num > 0) {
      return Math.round(num * 100000);
    }
  }

  // 3. Thousand matcher (e.g. "90 Thousand", "90k")
  const kMatch = primaryStr.match(/([0-9]+(?:\.[0-9]+)?)\s*(?:thousand|k)/i);
  if (kMatch) {
    const num = parseFloat(kMatch[1]);
    if (!isNaN(num) && num > 0) {
      return Math.round(num * 1000);
    }
  }

  // 4. Standard formatted digits (e.g. "₹ 16,19,000", "850000", "1619000.00")
  const digitsWithDot = primaryStr.replace(/[^0-9.]/g, '');
  if (digitsWithDot) {
    const parsedNum = parseFloat(digitsWithDot);
    if (!isNaN(parsedNum) && parsedNum > 0) {
      // If the number looks like a Lakh decimal written without the word "Lakh" (e.g. 5.99, 16.19, 27.34)
      if (parsedNum > 0 && parsedNum < 300) {
        return Math.round(parsedNum * 100000);
      }
      return Math.round(parsedNum);
    }
  }

  return fallback;
}

export function formatPriceLakhsOrCrores(priceInr: number | string | undefined | null): string {
  const num = parseExShowroomPriceInr(priceInr, 0);
  if (!num || num <= 0) return '₹ 0.00';

  if (num >= 10000000) {
    const cr = (num / 10000000).toFixed(2);
    return `₹ ${cr.replace(/\.00$/, '')} Crore`;
  }

  if (num >= 100000) {
    const lk = (num / 100000).toFixed(2);
    return `₹ ${lk.replace(/\.00$/, '')} Lakh`;
  }

  return `₹ ${num.toLocaleString('en-IN')}`;
}

export function formatPriceInr(priceInr: number | string | undefined | null): string {
  const num = parseExShowroomPriceInr(priceInr, 0);
  return `₹ ${num.toLocaleString('en-IN')}`;
}

export function estimateDefaultExShowroomPrice(
  category?: string,
  bodyType?: string,
  modelName?: string,
  fuelType?: string,
  manufacturer?: string
): number {
  const catLower = (category || '').toLowerCase();
  const bodyLower = (bodyType || '').toLowerCase();
  const modelLower = (modelName || '').toLowerCase();
  const mfgLower = (manufacturer || '').toLowerCase();

  if (catLower.includes('two-wheeler') || bodyLower.includes('motorcycle') || bodyLower.includes('scooter')) {
    if (fuelType?.toLowerCase().includes('electric') || modelLower.includes('ev') || modelLower.includes('450x') || modelLower.includes('s1')) {
      return 140000;
    }
    if (modelLower.includes('classic 350') || modelLower.includes('bullet') || modelLower.includes('himalayan')) {
      return 215000;
    }
    return 95000;
  }

  if (catLower.includes('commercial') || bodyLower.includes('truck') || bodyLower.includes('bus') || mfgLower.includes('ashok') || mfgLower.includes('eicher')) {
    if (bodyLower.includes('bus') || modelLower.includes('traveller') || modelLower.includes('urbania')) {
      return 2200000;
    }
    if (modelLower.includes('pro 3019') || modelLower.includes('heavy') || modelLower.includes('haulage')) {
      return 2850000;
    }
    if (modelLower.includes('bada dost') || modelLower.includes('yodha') || modelLower.includes('d-max')) {
      return 1050000;
    }
    if (modelLower.includes('ace') || modelLower.includes('jeeto') || modelLower.includes('supro')) {
      return 580000;
    }
    return 1400000;
  }

  // 0. Ultra-Luxury, Supercars & Exotics (Rolls-Royce, Bentley, Ferrari, Lamborghini, Aston Martin, McLaren, Maserati)
  if (mfgLower.includes('rolls') || mfgLower.includes('royce') || mfgLower.includes('bentley') || mfgLower.includes('ferrari') || mfgLower.includes('lamborghini') || mfgLower.includes('aston martin') || mfgLower.includes('mclaren') || mfgLower.includes('maserati') || modelLower.includes('phantom') || modelLower.includes('ghost') || modelLower.includes('cullinan') || modelLower.includes('continental') || modelLower.includes('flying spur') || modelLower.includes('urus') || modelLower.includes('huracan') || modelLower.includes('revuelto') || modelLower.includes('296 gtb') || modelLower.includes('purosangue')) {
    if (modelLower.includes('phantom') || modelLower.includes('cullinan') || modelLower.includes('revuelto') || modelLower.includes('purosangue')) return 85000000; // ₹ 8.50 Crore
    if (modelLower.includes('urus') || modelLower.includes('huracan') || modelLower.includes('continental') || modelLower.includes('flying spur') || modelLower.includes('296 gtb')) return 45000000; // ₹ 4.50 Crore
    return 40000000; // Default ₹ 4.00 Crore
  }

  // 1. Luxury EVs & CBU Import Brands (Tesla, BYD premium, Porsche, etc.)
  if (mfgLower.includes('tesla') || modelLower.includes('cybertruck') || modelLower.includes('model y') || modelLower.includes('model 3') || modelLower.includes('model s') || modelLower.includes('model x')) {
    if (modelLower.includes('model y')) return 5369000; // ₹ 53.69 Lakh (CarWale Delhi Base Ex-Showroom / Launch estimate)
    if (modelLower.includes('model 3')) return 7000000; // ₹ 70.00 Lakh (Estimated CBU launch price)
    if (modelLower.includes('model s') || modelLower.includes('model x')) return 7000000; // ₹ 70.00 Lakh - 1.2 Crore
    if (modelLower.includes('cybertruck')) return 12000000; // ₹ 1.20 Crore
    return 5500000; // Default Tesla base line ₹ 55.00 Lakh
  }

  // 2. High-end Luxury European & Global Marquees (Mercedes-Benz, BMW, Audi, Porsche, Volvo, Jaguar, Land Rover, Lexus)
  if (mfgLower.includes('bmw') || mfgLower.includes('mercedes') || mfgLower.includes('audi') || mfgLower.includes('porsche') || mfgLower.includes('volvo') || mfgLower.includes('jaguar') || mfgLower.includes('land rover') || mfgLower.includes('lexus') || mfgLower.includes('mini')) {
    if (modelLower.includes('taycan') || modelLower.includes('911') || modelLower.includes('panamera') || modelLower.includes('cayenne') || modelLower.includes('eqs') || modelLower.includes('maybach') || modelLower.includes('s-class') || modelLower.includes('7 series') || modelLower.includes('i7') || modelLower.includes('range rover') || modelLower.includes('defender') || modelLower.includes('lx 600')) {
      return 16500000; // ₹ 1.65 Crore (Flagship luxury)
    }
    if (modelLower.includes('e-class') || modelLower.includes('5 series') || modelLower.includes('a6') || modelLower.includes('gle') || modelLower.includes('x5') || modelLower.includes('q7') || modelLower.includes('velar') || modelLower.includes('xc90') || modelLower.includes('i4') || modelLower.includes('eqe') || modelLower.includes('e-tron')) {
      return 9200000; // ₹ 92.00 Lakh (Executive luxury)
    }
    if (modelLower.includes('c-class') || modelLower.includes('3 series') || modelLower.includes('a4') || modelLower.includes('glc') || modelLower.includes('x3') || modelLower.includes('q5') || modelLower.includes('evoque') || modelLower.includes('xc60')) {
      return 6800000; // ₹ 68.00 Lakh (Mid luxury)
    }
    if (modelLower.includes('ix1') || modelLower.includes('eqb') || modelLower.includes('ex40') || modelLower.includes('xc40') || modelLower.includes('c40') || modelLower.includes('x1') || modelLower.includes('gla') || modelLower.includes('a-class') || modelLower.includes('2 series') || modelLower.includes('q3') || modelLower.includes('cooper')) {
      return 4900000; // ₹ 49.00 Lakh (Entry luxury)
    }
    return 6500000; // ₹ 65.00 Lakh
  }

  // 3. Premium High-Capacity EVs & CBU Models (BYD Seal, Atto 3, Hyundai Ioniq 5, Kia EV6, EV9)
  if (modelLower.includes('seal') || modelLower.includes('atto 3') || modelLower.includes('sealion') || modelLower.includes('ioniq 5') || modelLower.includes('ev6') || modelLower.includes('ev9') || mfgLower.includes('byd')) {
    if (modelLower.includes('ev9')) return 13000000; // ₹ 1.30 Crore
    if (modelLower.includes('ev6')) return 6095000; // ₹ 60.95 Lakh
    if (modelLower.includes('ioniq 5')) return 4605000; // ₹ 46.05 Lakh
    if (modelLower.includes('seal')) return 4100000; // ₹ 41.00 Lakh
    if (modelLower.includes('atto 3') || modelLower.includes('e6') || modelLower.includes('sealion')) return 2490000; // ₹ 24.90 Lakh
    return 3200000;
  }

  // 4. Premium D-Segment & Luxury MPVs / 4x4s (Toyota Land Cruiser, Vellfire, Fortuner, Innova Hycross, Crysta, MG Gloster, Jeep Wrangler, Compass, Skoda Kodiaq, VW Tiguan)
  if (modelLower.includes('land cruiser') || modelLower.includes('vellfire')) {
    return 13000000; // ₹ 1.30 - 2.10 Crore
  }
  if (modelLower.includes('wrangler') || modelLower.includes('grand cherokee')) {
    return 6700000; // ₹ 67.00 - 80.00 Lakh
  }
  if (modelLower.includes('fortuner') || modelLower.includes('gloster') || modelLower.includes('kodiaq') || modelLower.includes('tiguan') || modelLower.includes('camry') || modelLower.includes('superb')) {
    return 3850000; // ₹ 38.50 Lakh
  }
  if (modelLower.includes('innova') || modelLower.includes('hycross') || modelLower.includes('crysta') || modelLower.includes('carnival') || modelLower.includes('compass')) {
    return 2650000; // ₹ 26.50 Lakh
  }

  // 5. Mid-Size SUVs & Crossovers (Mahindra XUV700, Scorpio-N, Thar, Roxx, Tata Safari, Harrier, Curvv, Hyundai Creta, Alcazar, Kia Seltos, Carens, MG Hector, ZS EV, Honda Elevate, Maruti Grand Vitara, Jimny, VW Taigun, Skoda Kushaq)
  if (bodyLower.includes('suv') || modelLower.includes('safari') || modelLower.includes('harrier') || modelLower.includes('xuv700') || modelLower.includes('scorpio') || modelLower.includes('thar') || modelLower.includes('curvv') || modelLower.includes('hector') || modelLower.includes('creta') || modelLower.includes('seltos') || modelLower.includes('grand vitara') || modelLower.includes('hyryder') || modelLower.includes('elevate') || modelLower.includes('taigun') || modelLower.includes('kushaq') || modelLower.includes('alcazar') || modelLower.includes('carens') || modelLower.includes('jimny')) {
    if (modelLower.includes('safari') || modelLower.includes('harrier') || modelLower.includes('xuv700') || modelLower.includes('scorpio-n') || modelLower.includes('roxx') || modelLower.includes('hector plus')) {
      return 2150000; // ₹ 21.50 Lakh
    }
    if (modelLower.includes('creta') || modelLower.includes('seltos') || modelLower.includes('grand vitara') || modelLower.includes('hyryder') || modelLower.includes('elevate') || modelLower.includes('taigun') || modelLower.includes('kushaq') || modelLower.includes('curvv') || modelLower.includes('scorpio classic') || modelLower.includes('thar')) {
      return 1550000; // ₹ 15.50 Lakh
    }
    if (modelLower.includes('nexon') || modelLower.includes('brezza') || modelLower.includes('sonet') || modelLower.includes('venue') || modelLower.includes('xuv 3xo') || modelLower.includes('xuv300') || modelLower.includes('fronx') || modelLower.includes('boul') || modelLower.includes('bolero') || modelLower.includes('tuv300')) {
      return 1150000; // ₹ 11.50 Lakh
    }
    if (modelLower.includes('punch') || modelLower.includes('exter') || modelLower.includes('ignis') || modelLower.includes('kiger') || modelLower.includes('magnite')) {
      return 820000; // ₹ 8.20 Lakh
    }
    return 1450000;
  }

  // 6. Sedans (Honda City, Hyundai Verna, VW Virtus, Skoda Slavia, Maruti Ciaz, Dzire, Honda Amaze, Hyundai Aura, Tata Tigor)
  if (bodyLower.includes('sedan') || modelLower.includes('city') || modelLower.includes('verna') || modelLower.includes('virtus') || modelLower.includes('slavia') || modelLower.includes('ciaz') || modelLower.includes('dzire') || modelLower.includes('amaze') || modelLower.includes('aura') || modelLower.includes('tigor')) {
    if (modelLower.includes('city') || modelLower.includes('verna') || modelLower.includes('virtus') || modelLower.includes('slavia') || modelLower.includes('ciaz')) return 1450000; // ₹ 14.50 Lakh
    if (modelLower.includes('dzire') || modelLower.includes('amaze') || modelLower.includes('aura') || modelLower.includes('tigor')) return 850000; // ₹ 8.50 Lakh
    return 1150000;
  }

  // 7. Hatchbacks (Maruti Swift, Baleno, Wagon R, Alto, Celerio, S-Presso, Tata Altroz, Tiago, Hyundai i20, Grand i10 Nios, Renault Kwid, Citroen C3)
  if (bodyLower.includes('hatchback') || modelLower.includes('swift') || modelLower.includes('baleno') || modelLower.includes('i20') || modelLower.includes('altroz') || modelLower.includes('tiago') || modelLower.includes('wagon r') || modelLower.includes('wagonr') || modelLower.includes('alto') || modelLower.includes('celerio') || modelLower.includes('grand i10') || modelLower.includes('kwid') || modelLower.includes('glanza') || modelLower.includes('c3')) {
    if (modelLower.includes('i20') || modelLower.includes('baleno') || modelLower.includes('altroz') || modelLower.includes('glanza')) return 890000; // ₹ 8.90 Lakh
    if (modelLower.includes('swift') || modelLower.includes('grand i10') || modelLower.includes('c3')) return 780000; // ₹ 7.80 Lakh
    if (modelLower.includes('tiago') || modelLower.includes('wagon r') || modelLower.includes('wagonr') || modelLower.includes('celerio')) return 640000; // ₹ 6.40 Lakh
    if (modelLower.includes('alto') || modelLower.includes('kwid') || modelLower.includes('s-presso')) return 460000; // ₹ 4.60 Lakh
    return 750000;
  }

  // 8. Commercial Heavy Trucks, Multi-Axle Tippers & Prime Movers
  if (catLower.includes('commercial') || bodyLower.includes('truck') || bodyLower.includes('tipper') || bodyLower.includes('tractor') || mfgLower.includes('bharatbenz') || mfgLower.includes('ashok leyland') || mfgLower.includes('tata prima') || mfgLower.includes('tata signa') || mfgLower.includes('eicher') || mfgLower.includes('volvo trucks') || mfgLower.includes('scania') || mfgLower.includes('man trucks')) {
    if (modelLower.includes('5525') || modelLower.includes('4825') || modelLower.includes('3528') || modelLower.includes('prima') || modelLower.includes('avtr') || modelLower.includes('heavy') || modelLower.includes('multi-axle') || modelLower.includes('tipper') || mfgLower.includes('volvo') || mfgLower.includes('scania')) {
      return 4650000; // ₹ 46.50 Lakh (Heavy commercial multi-axle / tipper)
    }
    if (modelLower.includes('pro 6035') || modelLower.includes('pro 3019') || modelLower.includes('signa') || modelLower.includes('haulage') || modelLower.includes('boss')) {
      return 3200000; // ₹ 32.00 Lakh (Medium/Heavy haulage)
    }
    if (modelLower.includes('partner') || modelLower.includes('bada dost') || modelLower.includes('pro 2000') || modelLower.includes('yodha') || modelLower.includes('d-max')) {
      return 1150000; // ₹ 11.50 Lakh (LCV pickup)
    }
    if (modelLower.includes('ace') || modelLower.includes('dost') || modelLower.includes('jeeto') || modelLower.includes('supro')) {
      return 620000; // ₹ 6.20 Lakh (SCV mini truck)
    }
    return 2400000;
  }

  // 9. Tractors & Agricultural Machinery (Mahindra, Sonalika, John Deere, Swaraj, New Holland, Kubota, Eicher Tractors, Escorts Farmtrac/Powertrac)
  if (catLower.includes('tractor') || bodyLower.includes('tractor') || catLower.includes('agriculture') || mfgLower.includes('sonalika') || mfgLower.includes('swaraj') || mfgLower.includes('john deere') || mfgLower.includes('new holland') || mfgLower.includes('kubota') || mfgLower.includes('farmtrac') || mfgLower.includes('powertrac')) {
    if (modelLower.includes('di 75') || modelLower.includes('90 hp') || modelLower.includes('4wd') || modelLower.includes('5075e') || modelLower.includes('crdi')) {
      return 1380000; // ₹ 13.80 Lakh (Heavy 65-90 HP 4WD Tractor)
    }
    if (modelLower.includes('585') || modelLower.includes('744') || modelLower.includes('55 hp') || modelLower.includes('tiger') || modelLower.includes('sikander')) {
      return 890000; // ₹ 8.90 Lakh (Standard 50-55 HP utility tractor)
    }
    return 690000; // ₹ 6.90 Lakh (General 35-45 HP tractor)
  }

  return 850000;
}
