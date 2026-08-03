export type VehicleCategory = 'Passenger Vehicle' | 'Commercial Vehicle' | 'Two-Wheeler';

export type BodyType = 
  // Passenger Vehicles
  | 'Hatchback' | 'Sedan' | 'SUV' | 'MPV' | 'Crossover' | 'Pickup' | 'SUV Coupé'
  // Commercial Vehicles
  | 'SCV (Small Commercial)' | 'LCV (Light Commercial)' | 'M&HCV Heavy Truck' | 'Tipper / Dumper' | 'Bus & Mini Bus' | 'Commercial Cargo Van'
  // Two-Wheelers
  | 'Scooter' | 'Electric Scooter' | 'Commuter Motorcycle' | 'Cruiser Motorcycle' | 'Sports Motorcycle' | 'Adventure Tourer';

export type FuelType = 'Petrol' | 'Diesel' | 'Electric' | 'CNG' | 'Hybrid' | 'LNG' | 'Hydrogen';
export type TransmissionType = 'Manual' | 'Automatic' | 'AMT' | 'DCT' | 'e-CVT' | 'CVT (Automatic)' | 'Sequential 4-Speed' | 'Sequential 5-Speed' | 'Sequential 6-Speed' | 'Direct Drive' | 'Synchromesh 6-Speed' | 'Synchromesh 9-Speed';
export type DriveType = 'FWD' | 'RWD' | 'AWD' | '4WD' | '2WD (Rear Chain)' | '2WD (Belt Drive)' | '4x2 Heavy' | '6x4 Heavy' | '8x4 Heavy';
export type LaunchStatus = 'Current' | 'Verification Pending' | 'Obsolete / Discontinued' | 'Newly Discovered Entrant';
export type OEMStatus = 'Active Operational' | 'Newly Discovered Entrant' | 'Operations Ceased (Data Frozen)';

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
}

export interface Variant {
  Variant_ID: string;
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
}

export interface VehicleImage {
  Image_ID: string;
  Variant_ID: string;
  Image_Type: 'Exterior_Front' | 'Exterior_Profile' | 'Exterior_Hero' | 'Interior_Dashboard' | 'Interior_Lounge' | 'Action_AWD' | 'Cockpit_Cabin' | 'Side_Profile';
  Image_URL: string;
}

export interface FlatVehicleRecord {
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

export type ActiveTab = 'master_tables' | 'relational_schema' | 'comparator' | 'deliverables' | 'analytics' | 'research_engine';

