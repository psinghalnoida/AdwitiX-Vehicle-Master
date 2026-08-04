import { CommodityRiverFeed, MaterialArchetypeRecipe, ValuationHistoryRecord, SystemAlertRecord } from '../types';

export const INITIAL_COMMODITY_FEEDS: CommodityRiverFeed[] = [
  {
    feed_id: 'RIVER_001',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'Ferrous',
    item_name: 'MS Scrap Heavy (Mild Steel)',
    unit: '₹/kg',
    rate_inr: 38.50,
    market_source: 'Mandi Scrap Portal (Mandi Gobindgarh)',
    quality_grade: 'IS 2548 Grade-A Heavy Melting',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_002',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'Ferrous',
    item_name: 'HMS 1 & 2 Scrap (Heavy Melting Steel)',
    unit: '₹/kg',
    rate_inr: 36.80,
    market_source: 'Alang Ship Recycling Exchange',
    quality_grade: '80:20 Mix Scrap Specification',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_003',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'Ferrous',
    item_name: 'Cast Iron (Engine Block / Brake Drums)',
    unit: '₹/kg',
    rate_inr: 44.20,
    market_source: 'Foundry Association Scrap Rate',
    quality_grade: 'Grey Iron Grade FG 200',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_004',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'Non-Ferrous',
    item_name: 'Aluminum Alloy Cast (Wheel / Cylinder)',
    unit: '₹/kg',
    rate_inr: 192.50,
    market_source: 'MCX Metal Index (Mumbai Hub)',
    quality_grade: 'AlSi7Mg Technical Alloy Grade',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_005',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'Non-Ferrous',
    item_name: 'Aluminum Body Sheet & Extrusions',
    unit: '₹/kg',
    rate_inr: 224.00,
    market_source: 'MCX Metal Index (Mumbai Hub)',
    quality_grade: '6061-T6 Extrusion Grade',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_006',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'Non-Ferrous',
    item_name: 'Copper Bright Wire & Telewire Grade',
    unit: '₹/kg',
    rate_inr: 765.00,
    market_source: 'MCX Metal Index (Copper Cathode)',
    quality_grade: '99.99% Pure Electrolytic Copper',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_007',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'PGM Index',
    item_name: 'Platinum Daily Fix (Catalysts)',
    unit: '₹/gram',
    rate_inr: 2840.00,
    market_source: 'London Platinum & Palladium Fix (LPMCL)',
    quality_grade: '99.95% Industrial Platinum',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_008',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'PGM Index',
    item_name: 'Palladium Daily Fix (Petrol Catalysts)',
    unit: '₹/gram',
    rate_inr: 2610.00,
    market_source: 'London Platinum & Palladium Fix (LPMCL)',
    quality_grade: '99.95% Industrial Palladium',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_009',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'PGM Index',
    item_name: 'Rhodium Core Daily Fix (Diesel/Gasoline)',
    unit: '₹/gram',
    rate_inr: 14350.00,
    market_source: 'Precious Metals Exchange (Frankfurt)',
    quality_grade: 'Rhodium PGM Sponge Standard',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_010',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'High-Value Assemblies',
    item_name: 'LED Matrix Headlamp Assembly',
    unit: '₹/unit',
    rate_inr: 6200.00,
    market_source: 'OEM Spare Parts Catalog / Salvage Index',
    quality_grade: 'Refurbisable OEM Tested Module',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_011',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'High-Value Assemblies',
    item_name: 'ECU / BMS Powertrain Control Unit',
    unit: '₹/unit',
    rate_inr: 14500.00,
    market_source: 'Bosch / Continental Auto Dismantling Index',
    quality_grade: 'Tested Microcontroller Chipset',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_012',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'High-Value Assemblies',
    item_name: 'Catalytic Converter (PGM Substrate Core)',
    unit: '₹/unit',
    rate_inr: 12800.00,
    market_source: 'Umicore / Johnson Matthey Recycling Index',
    quality_grade: 'Intact Ceramic Honeycomb Monolith',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_013',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'High-Value Assemblies',
    item_name: 'Alternator / Heavy Starter Motor',
    unit: '₹/unit',
    rate_inr: 3500.00,
    market_source: 'Auto Electrical Salvage Exchange',
    quality_grade: 'Copper Wound Heavy Duty Unit',
    verification_status: 'Verified'
  },
  {
    feed_id: 'RIVER_014',
    timestamp: '2026-08-03 10:30:00 IST',
    category: 'High-Value Assemblies',
    item_name: 'Alloy Wheels Set (4 Wheels Complete)',
    unit: '₹/unit',
    rate_inr: 9800.00,
    market_source: 'Automotive Salvage Traders Guild',
    quality_grade: 'Uncracked OEM Factory Alloys',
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

export const INITIAL_VALUATION_HISTORY: ValuationHistoryRecord[] = [
  {
    history_id: 'HIST_2026_08_03_001',
    date_timestamp: '2026-08-03',
    variant_id: 'VAR_SWIFT_ZXI_PLUS',
    variant_name: 'Maruti Suzuki Swift ZXi+ Dual Tone',
    oem_name: 'Maruti Suzuki India Ltd.',
    kerb_weight_kg: 920,
    ferrous_value_inr: 23023,
    non_ferrous_value_inr: 14168,
    pgm_assemblies_value_inr: 28400,
    total_recovery_value_trv_inr: 65591,
    verification_flag: 'Clean Water (100% Verified)'
  },
  {
    history_id: 'HIST_2026_08_02_001',
    date_timestamp: '2026-08-02',
    variant_id: 'VAR_SWIFT_ZXI_PLUS',
    variant_name: 'Maruti Suzuki Swift ZXi+ Dual Tone',
    oem_name: 'Maruti Suzuki India Ltd.',
    kerb_weight_kg: 920,
    ferrous_value_inr: 22800,
    non_ferrous_value_inr: 14000,
    pgm_assemblies_value_inr: 28100,
    total_recovery_value_trv_inr: 64900,
    verification_flag: 'Clean Water (100% Verified)'
  },
  {
    history_id: 'HIST_2026_08_01_001',
    date_timestamp: '2026-08-01',
    variant_id: 'VAR_SWIFT_ZXI_PLUS',
    variant_name: 'Maruti Suzuki Swift ZXi+ Dual Tone',
    oem_name: 'Maruti Suzuki India Ltd.',
    kerb_weight_kg: 920,
    ferrous_value_inr: 22600,
    non_ferrous_value_inr: 13900,
    pgm_assemblies_value_inr: 27900,
    total_recovery_value_trv_inr: 64400,
    verification_flag: 'Clean Water (100% Verified)'
  },
  {
    history_id: 'HIST_2026_08_03_002',
    date_timestamp: '2026-08-03',
    variant_id: 'VAR_CURVV_EV_EMPOWERED',
    variant_name: 'Tata Curvv EV Empowered+ 55kWh',
    oem_name: 'Tata Motors Passenger Vehicles',
    kerb_weight_kg: 1680,
    ferrous_value_inr: 31042,
    non_ferrous_value_inr: 160934,
    pgm_assemblies_value_inr: 45200,
    total_recovery_value_trv_inr: 237176,
    verification_flag: 'Clean Water (100% Verified)'
  },
  {
    history_id: 'HIST_2026_08_02_002',
    date_timestamp: '2026-08-02',
    variant_id: 'VAR_CURVV_EV_EMPOWERED',
    variant_name: 'Tata Curvv EV Empowered+ 55kWh',
    oem_name: 'Tata Motors Passenger Vehicles',
    kerb_weight_kg: 1680,
    ferrous_value_inr: 30800,
    non_ferrous_value_inr: 159500,
    pgm_assemblies_value_inr: 44800,
    total_recovery_value_trv_inr: 235100,
    verification_flag: 'Clean Water (100% Verified)'
  },
  {
    history_id: 'HIST_2026_08_03_003',
    date_timestamp: '2026-08-03',
    variant_id: 'VAR_THAR_ROXX_AX7L',
    variant_name: 'Mahindra Thar Roxx AX7L 4WD Diesel AT',
    oem_name: 'Mahindra & Mahindra Ltd.',
    kerb_weight_kg: 1980,
    ferrous_value_inr: 51075,
    non_ferrous_value_inr: 87348,
    pgm_assemblies_value_inr: 46800,
    total_recovery_value_trv_inr: 185223,
    verification_flag: 'Clean Water (100% Verified)'
  },
  {
    history_id: 'HIST_2026_08_03_004',
    date_timestamp: '2026-08-03',
    variant_id: 'VAR_PRIMA_5530S',
    variant_name: 'Tata Prima 5530.S Cummins BS6 Heavy Duty',
    oem_name: 'Tata Motors Commercial Vehicles',
    kerb_weight_kg: 8400,
    ferrous_value_inr: 242550,
    non_ferrous_value_inr: 241290,
    pgm_assemblies_value_inr: 78500,
    total_recovery_value_trv_inr: 562340,
    verification_flag: 'Clean Water (100% Verified)'
  }
];

export const INITIAL_SYSTEM_ALERTS: SystemAlertRecord[] = [
  {
    alert_id: 'ALT_0600_001',
    timestamp: '2026-08-03 06:00:14 IST',
    module: 'Module A (Master 06:00 AM)',
    severity: 'INFO',
    source: 'Automated 23-OEM Scraper Engine',
    message: 'Scanned 23 OEM portals. Toyota Kirloskar Motor HTML hash match - Zero payload change (Skipped rebuild). Tata Motors: Discovered new Curvv EV Empowered+ spec.'
  },
  {
    alert_id: 'ALT_1030_001',
    timestamp: '2026-08-03 10:30:05 IST',
    module: 'Module B (River 10:30 AM)',
    severity: 'INFO',
    source: 'Commodity Market Ingestion Feeds',
    message: 'Harvested 14 daily price vectors from Mandi Gobindgarh, MCX Copper/Aluminium Index, and LPMCL PGM fixing. Written directly to commodity_river table.'
  },
  {
    alert_id: 'ALT_CONC_001',
    timestamp: '2026-08-03 10:30:12 IST',
    module: 'Module C (Concoction)',
    severity: 'INFO',
    source: 'Admin-Locked Valuation Calculator',
    message: 'Executed deterministic TRV calculations across 100% active variants using locked valuation_recipe coefficients. Zero dirty water flagged.'
  },
  {
    alert_id: 'ALT_ARCH_001',
    timestamp: '2026-08-03 10:30:15 IST',
    module: 'Module D (Archive)',
    severity: 'INFO',
    source: 'valuation_history Time-Series Engine',
    message: 'Permanent snapshot written to valuation_history. Progressive time-series charts updated for 2026-08-03.'
  }
];
