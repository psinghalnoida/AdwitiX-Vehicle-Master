import { CommodityRiverFeed, MaterialArchetypeRecipe, ValuationHistoryRecord, SystemAlertRecord } from '../types';

// Pure dynamic data model - no static data arrays retained
export const INITIAL_COMMODITY_FEEDS: CommodityRiverFeed[] = [];

export const INITIAL_MATERIAL_ARCHETYPES: MaterialArchetypeRecipe[] = [
  { archetype_id: 'ARCH_HATCH', archetype_name: 'Hatchback / Small Car', body_types_covered: ['Hatchback', 'Scooter', 'Sedan'], steel_pct: 65, aluminum_pct: 12, copper_pct: 3, battery_li_ion_pct: 0, plastics_rubber_pct: 12, glass_other_pct: 8, assemblies_salvage_factor: 0.35, last_updated_by: 'Engine Hydro Sync', is_locked: true },
  { archetype_id: 'ARCH_SUV', archetype_name: 'SUV / MUV / Heavy PV', body_types_covered: ['SUV', 'MUV', 'Coupe'], steel_pct: 68, aluminum_pct: 14, copper_pct: 4, battery_li_ion_pct: 0, plastics_rubber_pct: 8, glass_other_pct: 6, assemblies_salvage_factor: 0.40, last_updated_by: 'Engine Hydro Sync', is_locked: true },
  { archetype_id: 'ARCH_EV', archetype_name: 'Electric Vehicle (EV)', body_types_covered: ['EV', 'Electric'], steel_pct: 45, aluminum_pct: 22, copper_pct: 8, battery_li_ion_pct: 15, plastics_rubber_pct: 6, glass_other_pct: 4, assemblies_salvage_factor: 0.50, last_updated_by: 'Engine Hydro Sync', is_locked: true },
  { archetype_id: 'ARCH_CV', archetype_name: 'Commercial Cargo Truck', body_types_covered: ['Pickup Truck', 'Truck', 'Bus'], steel_pct: 75, aluminum_pct: 8, copper_pct: 2, battery_li_ion_pct: 0, plastics_rubber_pct: 10, glass_other_pct: 5, assemblies_salvage_factor: 0.30, last_updated_by: 'Engine Hydro Sync', is_locked: true }
];

export const INITIAL_VALUATION_HISTORY: ValuationHistoryRecord[] = [];

export const INITIAL_SYSTEM_ALERTS: SystemAlertRecord[] = [];
