import { VehicleRepository } from '../repositories/vehicle.repository';
import { INITIAL_ASSEMBLIES } from '../data/assemblyData';
import { buildCanonicalFromFlatRecord, matchFreeTextToCanonicalIdentity, generateCanonicalId } from '../data/canonicalData';
import { CanonicalVehicleIdentity, AssemblyMaster } from '../types';

export class VehicleService {
  private repo: VehicleRepository;

  constructor() {
    this.repo = new VehicleRepository();
  }

  async getCanonicalIdentities(): Promise<CanonicalVehicleIdentity[]> {
    const flatRecords = await this.getFlatRecords();
    const map = new Map<string, CanonicalVehicleIdentity>();
    for (const rec of flatRecords) {
      const canonical = buildCanonicalFromFlatRecord(rec as any);
      if (!map.has(canonical.canonical_vehicle_id)) {
        map.set(canonical.canonical_vehicle_id, canonical);
      }
    }
    return Array.from(map.values());
  }

  async matchCanonicalIdentity(query: string) {
    const canonicalList = await this.getCanonicalIdentities();
    return matchFreeTextToCanonicalIdentity(query, canonicalList);
  }

  async getAssemblyMaster(): Promise<AssemblyMaster[]> {
    return INITIAL_ASSEMBLIES;
  }

  async getVariantAssemblyBreakdown(variantId: string) {
    const flatRecords = await this.getFlatRecords();
    const found = flatRecords.find(r => r.Variant_ID === variantId);

    const assemblies = INITIAL_ASSEMBLIES.map(asm => {
      let activeSub = asm.sub_assemblies || [];
      // Filter out EV battery for pure petrol/diesel or vice versa
      if (found) {
        if (found.Fuel_Type !== 'Electric' && found.Fuel_Type !== 'Hybrid' && asm.assembly_id === 'ASM-EV-BATTERY') {
          activeSub = [];
        }
      }
      return {
        ...asm,
        sub_assemblies: activeSub,
      };
    }).filter(a => a.sub_assemblies.length > 0);

    return {
      variant_id: variantId,
      canonical_id: found ? generateCanonicalId(found.Manufacturer_Name, found.Model_Name, found.Variant_Name, found.Fuel_Type, found.Transmission) : `CVI_${variantId}`,
      vehicle_summary: found ? `${found.Manufacturer_Name} ${found.Model_Name} ${found.Variant_Name}` : 'Vehicle Variant',
      assemblies_count: assemblies.length,
      assemblies,
    };
  }

  async getFlatRecords() {
    const variants = await this.repo.getAllVariants();
    
    return variants.map(v => {
      const mod = v.model;
      const mfg = mod.manufacturer;
      const spec = v.specifications;

      return {
        Canonical_Vehicle_ID: generateCanonicalId(mfg.manufacturer_name, mod.model_name, v.variant_name, v.fuel_type, v.transmission),
        Variant_ID: v.variant_id,
        Model_ID: mod.model_id,
        Manufacturer_ID: mfg.manufacturer_id,
        Manufacturer_Name: mfg.manufacturer_name,
        Model_Name: mod.model_name,
        Variant_Name: v.variant_name,
        Category: mod.category,
        Body_Type: mod.body_type,
        Fuel_Type: v.fuel_type,
        Transmission: v.transmission,
        Drive_Type: v.drive_type,
        Seating_Capacity: v.seating_capacity,
        Engine_CC: v.engine_cc || 'N/A',
        Battery_Capacity_kWh: v.battery_capacity_kwh || 'N/A',
        Power_PS: spec?.power_ps || 'N/A',
        Torque_Nm: spec?.torque_nm || 'N/A',
        Ground_Clearance_mm: spec?.ground_clearance_mm || 'N/A',
        Payload_Capacity_kg: spec?.payload_capacity_kg || 'N/A',
        Typical_Scrap_Weight_kg: spec?.typical_scrap_weight_kg || 1000,
        Status: v.status,
        Official_Model_URL: mod.official_model_url,
        Source: v.source || 'Prisma Database',
        Source_Confidence: (v.source_confidence as any) || 'OEM_OFFICIAL',
        Major_Assemblies: spec?.major_assemblies || 'N/A',
        High_Value_Parts: spec?.high_value_parts || 'N/A',
        Known_Salvage_Demand: spec?.known_salvage_demand || 'Medium',
      };
    });
  }

  async getAllManufacturers() {
    return this.repo.getAllManufacturers();
  }

  async getFormattedManufacturers() {
    const mfgs = await this.repo.getAllManufacturers();
    return mfgs.map(m => ({
      Manufacturer_ID: m.manufacturer_id,
      Manufacturer_Name: m.manufacturer_name,
      Website: m.website,
      Country: m.country,
      Category: m.category,
      Active_Models_Count: m.models ? m.models.length : 0,
      OEM_Status: m.oem_status,
    }));
  }

  async getAllModels() {
    return this.repo.getAllModels();
  }

  async getFormattedModels() {
    const models = await this.repo.getAllModels();
    return models.map(m => ({
      Model_ID: m.model_id,
      Manufacturer_ID: m.manufacturer_id,
      Category: m.category,
      Model_Name: m.model_name,
      Launch_Date: m.launch_date || '',
      Discontinued_Date: m.discontinued_date || 'N/A',
      Body_Type: m.body_type,
      Official_Model_URL: m.official_model_url,
    }));
  }

  async getAllVariants() {
    return this.repo.getAllVariants();
  }

  async getFormattedVariants() {
    const variants = await this.repo.getAllVariants();
    return variants.map(v => ({
      Variant_ID: v.variant_id,
      Model_ID: v.model_id,
      Variant_Name: v.variant_name,
      Fuel: v.fuel_type,
      Transmission: v.transmission,
      Drive: v.drive_type,
      Seats: v.seating_capacity,
      Engine: v.engine_cc || 'N/A',
      Battery: v.battery_capacity_kwh || 'N/A',
      Status: v.status,
      Official_Model_URL: v.model.official_model_url,
      Source: v.source || 'Prisma Database',
      Source_Confidence: (v.source_confidence as any) || 'OEM_OFFICIAL',
    }));
  }

  async getFormattedSpecifications() {
    const specs = await this.repo.getAllSpecifications();
    return specs.map(s => ({
      Spec_ID: `SPC_${s.spec_id}`,
      Variant_ID: s.variant_id,
      Power_PS: s.power_ps || 'N/A',
      Torque_Nm: s.torque_nm || 'N/A',
      Ground_Clearance_mm: s.ground_clearance_mm || 'N/A',
      Payload_Capacity_kg: s.payload_capacity_kg || 'N/A',
      Typical_Scrap_Weight_kg: s.typical_scrap_weight_kg || 1000,
      Major_Assemblies: s.major_assemblies ? s.major_assemblies.split(', ') : [],
      High_Value_Parts: s.high_value_parts ? s.high_value_parts.split(', ') : [],
      Known_Salvage_Demand: s.known_salvage_demand || 'Medium',
    }));
  }

  async createVehicleFromRecord(record: {
    category: string;
    manufacturer: string;
    model: string;
    variant: string;
    body_type?: string;
    fuel_type?: string;
    engine_cc?: string;
    battery_capacity_kwh?: string;
    transmission?: string;
    drive_type?: string;
    seating_capacity?: number;
    power_ps?: string;
    torque_nm?: string;
    official_model_url?: string;
    typical_scrap_weight_kg?: number;
    source?: string;
    source_confidence?: string;
  }) {
    const mfgId = `MFG_CUST_${record.manufacturer.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}`;
    const modelId = `MOD_CUST_${record.model.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}`;
    const variantId = `VAR_CUST_${record.variant.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}_${Date.now().toString().slice(-4)}`;

    // Ensure Manufacturer
    try {
      await this.repo.createManufacturer({
        manufacturer_id: mfgId,
        manufacturer_name: record.manufacturer,
        website: `https://www.${record.manufacturer.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
        category: record.category || 'Passenger Vehicle',
      });
    } catch {
      // Manufacturer might already exist
    }

    // Ensure Model
    try {
      await this.repo.createModel({
        model_id: modelId,
        manufacturer_id: mfgId,
        model_name: record.model,
        category: record.category || 'Passenger Vehicle',
        body_type: record.body_type || 'SUV',
        official_model_url: record.official_model_url || `https://www.${record.manufacturer.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      });
    } catch {
      // Model might already exist
    }

    // Create Variant with Specs
    return this.repo.createVariantWithSpec({
      variant_id: variantId,
      model_id: modelId,
      variant_name: record.variant,
      fuel_type: record.fuel_type || 'Petrol',
      transmission: record.transmission || 'Manual',
      drive_type: record.drive_type || 'FWD',
      seating_capacity: record.seating_capacity || 5,
      engine_cc: record.engine_cc || 'N/A',
      battery_capacity_kwh: record.battery_capacity_kwh || 'N/A',
      status: 'Current',
      source: record.source || 'Adwitix Research API Persistence',
      source_confidence: record.source_confidence || 'OEM_OFFICIAL',
      specifications: {
        power_ps: record.power_ps || 'N/A',
        torque_nm: record.torque_nm || 'N/A',
        typical_scrap_weight_kg: record.typical_scrap_weight_kg || 1000,
        known_salvage_demand: 'High',
      },
    });
  }
}
