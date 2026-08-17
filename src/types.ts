export type VehicleCategory = 'Passenger Vehicle' | 'Commercial Vehicle' | 'Two-Wheeler';

export type BodyType = 
  // Passenger Vehicles
  | 'Hatchback' | 'Sedan' | 'SUV' | 'MPV' | 'Crossover' | 'Pickup' | 'SUV Coupé' | 'SUV Coupe'
  // Commercial Vehicles
  | 'Truck' | 'Bus' | 'SCV (Small Commercial)' | 'LCV (Light Commercial)' | 'M&HCV Heavy Truck' | 'Tipper / Dumper' | 'Bus & Mini Bus' | 'Commercial Cargo Van'
  // Two-Wheelers
  | 'Motorcycle' | 'Scooter' | 'Electric Scooter' | 'Commuter Motorcycle' | 'Cruiser Motorcycle' | 'Sports Motorcycle' | 'Adventure Tourer';

export type FuelType = 'Petrol' | 'Diesel' | 'Electric' | 'CNG' | 'Hybrid' | 'LNG' | 'Hydrogen';
export type TransmissionType = 'Manual' | 'Automatic' | 'AMT' | 'DCT' | 'DCA' | 'e-CVT' | 'CVT (Automatic)' | 'Sequential 4-Speed' | 'Sequential 5-Speed' | 'Sequential 6-Speed' | 'Direct Drive' | 'Synchromesh 6-Speed' | 'Synchromesh 9-Speed';
export type DriveType = 'FWD' | 'RWD' | 'AWD' | '4WD' | '2WD (Rear Chain)' | '2WD (Belt Drive)' | '4x2 Heavy' | '6x4 Heavy' | '8x4 Heavy';
export type LaunchStatus = 'Current' | 'Verification Pending' | 'Obsolete / Discontinued' | 'Newly Discovered Entrant';
export type OEMStatus = 'Active Operational' | 'Newly Discovered Entrant' | 'Operations Ceased (Data Frozen)';
export type SourceConfidence = 'OEM_OFFICIAL' | 'THIRD_PARTY_SCRAPER' | 'UNVERIFIED_SOURCE' | 'SEED_DEMO_DATA' | 'FALLBACK_DATA' | 'CARWALE_DIRECT' | 'CARWALE_AI_SEARCH_EXTRACTED';

export interface Manufacturer {
  Manufacturer_ID: string;
  Manufacturer_Name: string;
  Website: string;
  Country: string;
  Category: VehicleCategory;
  Logo_Placeholder?: string;
  Active_Models_Count?: number;
  OEM_Status?: OEMStatus;
}

export interface VehicleModel {
  Model_ID: string;
  Manufacturer_ID: string;
  Model_Name: string;
  Category: VehicleCategory;
  Launch_Date: string;
  Discontinued_Date: string; // 'N/A' for active
  Body_Type: BodyType;
  Official_Model_URL: string;
  Generation?: string;
  Price_Range?: string;
  Ex_Showroom_Price_INR?: number | string;
}

export interface CanonicalVehicleIdentity {
  canonical_vehicle_id: string;
  canonical_name: string;
  variant_id: string;
  manufacturer_name: string;
  model_name: string;
  variant_name: string;
  fuel_type: string;
  transmission: string;
  body_type: string;
  year_range: string;
  segment_code: string;
  fingerprint_hash: string;
  status: 'ACTIVE' | 'DEPRECATED' | 'PENDING_AUDIT';
  created_at?: string;
  updated_at?: string;
}

export interface AssemblyMaster {
  assembly_id: string;
  assembly_code: string;
  assembly_name: string;
  category: 'Powertrain' | 'EV Battery & HV' | 'Transmission' | 'Chassis & Axles' | 'Body Shell & Frame' | 'Electrical & ECUs' | 'Cabin & Safety';
  description: string;
  criticality: 'Critical' | 'High' | 'Medium';
  sub_assemblies?: SubAssemblyMaster[];
}

export interface SubAssemblyMaster {
  sub_assembly_id: string;
  assembly_id: string;
  sub_assembly_code: string;
  sub_assembly_name: string;
  material_composition: string;
  evidence_type: string;
  salvage_factor: number;
  evidence_verification_rule: string;
}

export interface VehicleAssemblyLink {
  link_id: string;
  variant_id: string;
  sub_assembly_id: string;
  quantity: number;
  notes?: string;
  sub_assembly?: SubAssemblyMaster;
}

export interface Variant {
  Variant_ID: string;
  Canonical_Vehicle_ID?: string;
  Model_ID: string;
  Variant_Name: string;
  Fuel: FuelType;
  Transmission: TransmissionType;
  Drive: DriveType;
  Seats: number;
  Engine: string; // e.g., '1197cc' or 'N/A'
  Battery: string; // e.g., '55kWh' or 'N/A'
  Status: LaunchStatus;
  Source: string;
  Source_Confidence?: SourceConfidence;
  Ex_Showroom_Price_INR?: number | string;
  Price_Ex_Showroom?: string;
}

export interface Specification {
  Variant_ID: string;
  Power_PS: number | string;
  Torque_Nm: number | string;
  Fuel_Tank_L: number | string;
  Kerb_Weight_kg: number | string;
  Ground_Clearance_mm: number | string;
  Tyres: string;
  Payload_Capacity_kg?: number | string; // For CVs
  Seat_Height_mm?: number | string; // For Two-Wheelers
  // 9 Extended Technical & Salvage Attributes
  Engine_Type?: string;
  Gearbox?: string;
  Airbags_Count?: number | string;
  Battery_Position?: string;
  Motor_Position?: string;
  Typical_Scrap_Weight_kg?: number | string;
  Major_Assemblies?: string;
  High_Value_Parts?: string;
  Known_Salvage_Demand?: string;
  Ex_Showroom_Price_INR?: number | string;
}

export interface VehicleImage {
  Image_ID: string;
  Variant_ID: string;
  Image_Type: 'Exterior_Front' | 'Exterior_Profile' | 'Exterior_Hero' | 'Interior_Dashboard' | 'Interior_Lounge' | 'Action_AWD' | 'Cockpit_Cabin' | 'Side_Profile';
  Image_URL: string;
}

export type DataOrigin = 'live_db' | 'gemini_ingestion' | 'carwale_ingestion' | 'manual_entry' | 'seed' | 'fallback';

export interface FlatVehicleRecord {
  Canonical_Vehicle_ID?: string;
  Manufacturer: string;
  Model: string;
  Variant: string;
  Category: VehicleCategory;
  Body_Type: BodyType;
  Fuel_Type: FuelType;
  Engine_CC: string;
  Battery_Capacity_kWh: string;
  Transmission: TransmissionType;
  Drive_Type: DriveType;
  Seating: number;
  Status: LaunchStatus;
  Official_Model_URL: string;
  Source: string;
  Source_Confidence?: SourceConfidence;
  Data_Source?: DataOrigin;
  Data_Source_Label?: string;
  Is_Fallback?: boolean;
  Kerb_Weight_kg?: number | string;
  // Extended fields for rich details
  Power_PS?: number | string;
  Torque_Nm?: number | string;
  Ground_Clearance_mm?: number | string;
  Payload_Capacity_kg?: number | string;
  Variant_ID?: string;
  Model_ID?: string;
  Manufacturer_ID?: string;
  OEM_Status?: OEMStatus;
  Last_Audited_At?: string;
  // 9 Technical & Salvage Attributes
  Engine_Type?: string;
  Gearbox?: string;
  Airbags_Count?: number | string;
  Battery_Position?: string;
  Motor_Position?: string;
  Typical_Scrap_Weight_kg?: number | string;
  Major_Assemblies?: string;
  High_Value_Parts?: string;
  Known_Salvage_Demand?: string;
  Ex_Showroom_Price_INR?: number | string;
}

export interface DailyScheduleConfig {
  scheduledTime: string; // e.g. "06:00 AM IST"
  isEnabled: boolean;
  frequency: 'Daily' | 'Twice Daily' | 'Weekly';
  lastRunTimestamp: string;
  nextRunTimestamp: string;
  totalOEMsScanned: number;
  newEntrantsDiscovered: number;
  modelsUpdatedDelta: number;
  obsoleteModelsFrozen: number;
}

export type ActiveTab = 'canonical_registry' | 'assembly_master' | 'master_tables' | 'relational_schema' | 'comparator' | 'river_concoction' | 'public_query' | 'deliverables' | 'analytics' | 'research_engine' | 'hourly_sync';

export type LedgerEventType = 'DATA_FETCH' | 'CREATION' | 'UPDATE' | 'DELETION' | 'GEMINI_SYNC';

export interface DataLedgerEntry {
  ledger_id: string;
  timestamp: string; // ISO or formatted date & time
  event_type: LedgerEventType;
  source: string;
  action_title: string;
  details?: string;
  updates_made?: string;
  deletions_made?: string;
  status: 'SUCCESS' | 'IN_PROGRESS' | 'FAILED';
  duration_ms?: number;
}

export interface CommodityRiverFeed {
  feed_id: string;
  timestamp: string;
  category: 'Ferrous' | 'Non-Ferrous' | 'PGM Index' | 'High-Value Assemblies' | 'Ferrous Scrap' | 'Non-Ferrous Scrap' | 'Battery & Hazardous' | 'PGM Assemblies' | 'Plastics & Rubber' | (string & {});
  item_name: string;
  unit: '₹/kg' | '₹/gram' | '₹/unit' | (string & {});
  rate_inr: number;
  market_source: string;
  quality_grade: string;
  verification_status: 'Verified' | 'Verification Pending' | 'Clean Water (100% Verified)' | (string & {});
}

export interface MaterialArchetypeRecipe {
  archetype_id: string;
  archetype_name: string;
  body_types_covered: string[];
  steel_pct: number;
  aluminum_pct: number;
  copper_pct: number;
  battery_li_ion_pct: number;
  plastics_rubber_pct: number;
  glass_other_pct: number;
  assemblies_salvage_factor: number; // e.g., 0.35 (35% of MSRP)
  last_updated_by: string;
  is_locked: boolean;
}

export interface ValuationHistoryRecord {
  history_id: string;
  date_timestamp: string;
  variant_id: string;
  variant_name: string;
  oem_name: string;
  kerb_weight_kg: number;
  ferrous_value_inr: number;
  non_ferrous_value_inr: number;
  pgm_assemblies_value_inr: number;
  total_recovery_value_trv_inr: number;
  verification_flag: 'Clean Water (100% Verified)' | 'Dirty Water (Verification Pending)';
}

export interface SystemAlertRecord {
  alert_id: string;
  timestamp: string;
  module: 'Module A (Master 06:00 AM)' | 'Module B (River 10:30 AM)' | 'Module C (Concoction)' | 'Module D (Archive)' | (string & {});
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  source: string;
  message: string;
}

export interface ScrapedVehicleInput {
  manufacturer: string;
  model: string;
  variant: string;
  category?: VehicleCategory | string;
  body_type?: BodyType | string;
  fuel_type?: FuelType | string;
  transmission?: TransmissionType | string;
  drive_type?: DriveType | string;
  seating_capacity?: number;
  engine_cc?: string;
  battery_capacity_kwh?: string;
  power_ps?: string;
  torque_nm?: string;
  ground_clearance_mm?: string;
  payload_capacity_kg?: string;
  typical_scrap_weight_kg?: number;
  official_model_url?: string;
  source?: string;
  source_confidence?: SourceConfidence | string;
  major_assemblies?: string;
  high_value_parts?: string;
  known_salvage_demand?: string;
}

export interface ReconciliationItemResult {
  oem_name: string;
  model_name: string;
  variant_name: string;
  action: 'APPENDED_NEW_VARIANT' | 'FIELD_UPDATED' | 'SKIPPED_RETAINED_HIGHER_CONFIDENCE' | 'SKIPPED_NO_CHANGE';
  variant_id?: string;
  incoming_confidence: string;
  existing_confidence?: string;
  updated_fields?: string[];
  reason?: string;
}

export interface ReconciliationResult {
  success: boolean;
  total_processed: number;
  appended_count: number;
  updated_count: number;
  skipped_count: number;
  details: ReconciliationItemResult[];
  timestamp: string;
}


