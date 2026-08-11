import { CommodityRiverFeed, MaterialArchetypeRecipe, ValuationHistoryRecord, SystemAlertRecord } from '../types';

export const INITIAL_COMMODITY_FEEDS: CommodityRiverFeed[] = [
  {
    feed_id: 'RIV_FERR_001',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'Ferrous Scrap',
    item_name: 'HMS 1&2 Heavy Melting Scrap',
    unit: '₹/kg',
    rate_inr: 38.50,
    market_source: 'Mandi Gobindgarh (Punjab)',
    quality_grade: 'IS 2548 Heavy Grade',
    verification_status: 'Clean Water (100% Verified)'
  },
  {
    feed_id: 'RIV_FERR_002',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'Ferrous Scrap',
    item_name: 'Shredded Steel Scrap',
    unit: '₹/kg',
    rate_inr: 41.20,
    market_source: 'Alang Shipbreaking Yard (Gujarat)',
    quality_grade: 'ISRI 211 Grade',
    verification_status: 'Clean Water (100% Verified)'
  },
  {
    feed_id: 'RIV_FERR_003',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'Ferrous Scrap',
    item_name: 'Cast Iron Scrap',
    unit: '₹/kg',
    rate_inr: 36.80,
    market_source: 'Jalna Steel Market (Maharashtra)',
    quality_grade: 'Automotive Engine Block Grade',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIV_FERR_004',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'Ferrous Scrap',
    item_name: 'CRCA Steel Sheet Scrap',
    unit: '₹/kg',
    rate_inr: 44.50,
    market_source: 'Delhi Wazirpur Mandi',
    quality_grade: 'Pressed Body Panel Grade',
    verification_status: 'Clean Water (100% Verified)'
  },
  {
    feed_id: 'RIV_NONFERR_001',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'Non-Ferrous Scrap',
    item_name: 'Aluminum Cast Scrap (Engine & Wheels)',
    unit: '₹/kg',
    rate_inr: 162.00,
    market_source: 'Chennai Metal Exchange',
    quality_grade: 'ISRI Tense/Tabor',
    verification_status: 'Clean Water (100% Verified)'
  },
  {
    feed_id: 'RIV_NONFERR_002',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'Non-Ferrous Scrap',
    item_name: 'Copper Harness Wire Scrap (Berry)',
    unit: '₹/kg',
    rate_inr: 685.00,
    market_source: 'Mumbai Metal Exchange (Bhiwandi)',
    quality_grade: 'ISRI Berry 99.9% Bright',
    verification_status: 'Clean Water (100% Verified)'
  },
  {
    feed_id: 'RIV_NONFERR_003',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'Non-Ferrous Scrap',
    item_name: 'Brass Honey Scrap',
    unit: '₹/kg',
    rate_inr: 460.00,
    market_source: 'Jamnagar Brass Mandi',
    quality_grade: 'ISRI Honey Standard',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIV_BATT_001',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'Battery & Hazardous',
    item_name: 'Lead-Acid Battery Scrap (SLI)',
    unit: '₹/kg',
    rate_inr: 92.00,
    market_source: 'Hyderabad Industrial Scrap Yard',
    quality_grade: 'Drained Heavy SLI Grade',
    verification_status: 'Clean Water (100% Verified)'
  },
  {
    feed_id: 'RIV_BATT_002',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'Battery & Hazardous',
    item_name: 'EV Li-ion NMC Battery Pack Scrap',
    unit: '₹/kg',
    rate_inr: 340.00,
    market_source: 'Bengaluru E-Waste & Battery Hub',
    quality_grade: 'Black Mass Recovery Grade',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIV_PGM_001',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'PGM Assemblies',
    item_name: 'Catalytic Converter Substrate Assembly',
    unit: '₹/kg',
    rate_inr: 24500.00,
    market_source: 'MCX / Spot Metal Exchange',
    quality_grade: 'Platinum-Palladium-Rhodium High Grade',
    verification_status: 'Clean Water (100% Verified)'
  },
  {
    feed_id: 'RIV_PLAST_001',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'Plastics & Rubber',
    item_name: 'Automotive Polypropylene (PP/ABS) Bumper Scrap',
    unit: '₹/kg',
    rate_inr: 38.00,
    market_source: 'Mundra Recycling Hub (Gujarat)',
    quality_grade: 'Regrind Commercial Grade',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIV_RUBB_001',
    timestamp: new Date().toISOString().slice(0, 10) + ' 10:30:00 IST',
    category: 'Plastics & Rubber',
    item_name: 'Scrap Automotive Tyres / Crumb Rubber',
    unit: '₹/kg',
    rate_inr: 14.50,
    market_source: 'Ludhiana Rubber Recycling Yard',
    quality_grade: 'Steel-Free Mesh Crumb',
    verification_status: 'Verified'
  }
];

export const INITIAL_MATERIAL_ARCHETYPES: MaterialArchetypeRecipe[] = [
  {
    archetype_id: 'RECIPE_HATCH',
    archetype_name: 'Hatchback Archetype',
    body_types_covered: ['Hatchback'],
    steel_pct: 65,
    aluminum_pct: 8,
    copper_pct: 3,
    battery_li_ion_pct: 0,
    plastics_rubber_pct: 14,
    glass_other_pct: 10,
    assemblies_salvage_factor: 0.35,
    last_updated_by: 'Super-Admin (Piyush Singhal)',
    is_locked: true
  },
  {
    archetype_id: 'RECIPE_SEDAN',
    archetype_name: 'Sedan Archetype',
    body_types_covered: ['Sedan'],
    steel_pct: 63,
    aluminum_pct: 10,
    copper_pct: 3,
    battery_li_ion_pct: 0,
    plastics_rubber_pct: 14,
    glass_other_pct: 10,
    assemblies_salvage_factor: 0.36,
    last_updated_by: 'Super-Admin (Piyush Singhal)',
    is_locked: true
  },
  {
    archetype_id: 'RECIPE_SUV',
    archetype_name: 'SUV & Crossover Archetype',
    body_types_covered: ['SUV', 'MPV', 'Crossover', 'Pickup', 'SUV Coupé'],
    steel_pct: 67,
    aluminum_pct: 9,
    copper_pct: 3.5,
    battery_li_ion_pct: 0,
    plastics_rubber_pct: 12.5,
    glass_other_pct: 8,
    assemblies_salvage_factor: 0.38,
    last_updated_by: 'Super-Admin (Piyush Singhal)',
    is_locked: true
  },
  {
    archetype_id: 'RECIPE_EV',
    archetype_name: 'Electric Vehicle (EV) Archetype',
    body_types_covered: ['Electric', 'EV'],
    steel_pct: 48,
    aluminum_pct: 18,
    copper_pct: 8,
    battery_li_ion_pct: 14,
    plastics_rubber_pct: 10,
    glass_other_pct: 2,
    assemblies_salvage_factor: 0.52,
    last_updated_by: 'Super-Admin (Piyush Singhal)',
    is_locked: true
  },
  {
    archetype_id: 'RECIPE_CV',
    archetype_name: 'Commercial Vehicle (CV) Heavy',
    body_types_covered: ['SCV (Small Commercial)', 'LCV (Light Commercial)', 'M&HCV Heavy Truck', 'Tipper / Dumper', 'Bus & Mini Bus', 'Commercial Cargo Van'],
    steel_pct: 75,
    aluminum_pct: 5,
    copper_pct: 2.5,
    battery_li_ion_pct: 0,
    plastics_rubber_pct: 8.5,
    glass_other_pct: 9,
    assemblies_salvage_factor: 0.30,
    last_updated_by: 'Super-Admin (Piyush Singhal)',
    is_locked: true
  },
  {
    archetype_id: 'RECIPE_2W',
    archetype_name: 'Two-Wheeler (2W) Archetype',
    body_types_covered: ['Scooter', 'Electric Scooter', 'Commuter Motorcycle', 'Cruiser Motorcycle', 'Sports Motorcycle', 'Adventure Tourer'],
    steel_pct: 60,
    aluminum_pct: 20,
    copper_pct: 3.5,
    battery_li_ion_pct: 4,
    plastics_rubber_pct: 8.5,
    glass_other_pct: 4,
    assemblies_salvage_factor: 0.28,
    last_updated_by: 'Super-Admin (Piyush Singhal)',
    is_locked: true
  }
];

export const INITIAL_VALUATION_HISTORY: ValuationHistoryRecord[] = [];

export const INITIAL_SYSTEM_ALERTS: SystemAlertRecord[] = [];
