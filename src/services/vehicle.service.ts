import { VehicleRepository } from '../repositories/vehicle.repository';
import { INITIAL_ASSEMBLIES } from '../data/assemblyData';
import { buildCanonicalFromFlatRecord, matchFreeTextToCanonicalIdentity, generateCanonicalId } from '../data/canonicalData';
import { CanonicalVehicleIdentity, AssemblyMaster } from '../types';
import {
  buildSalvageAttributes,
  estimateScrapWeightKg,
  normalizeBodyType,
  normalizeCategory,
  normalizeDriveType,
  normalizeFuelType,
  normalizeTransmission,
  stableManufacturerId,
  stableModelId,
  stableVariantId,
} from '../lib/vehicleIds';

export class VehicleService {
  private repo: VehicleRepository;
  private manufacturerCache: Map<string, any> | null = null;
  private manufacturerCacheAt = 0;

  constructor() {
    this.repo = new VehicleRepository();
  }

  private async resolveManufacturer(manufacturerName: string) {
    const now = Date.now();
    if (!this.manufacturerCache || now - this.manufacturerCacheAt > 30_000) {
      const all = await this.repo.getAllManufacturers().catch(() => []);
      this.manufacturerCache = new Map<string, any>();
      for (const m of all as any[]) {
        this.manufacturerCache.set(String(m.manufacturer_name || '').toLowerCase(), m);
      }
      this.manufacturerCacheAt = now;
    }

    const needle = manufacturerName.toLowerCase().trim();
    if (this.manufacturerCache.has(needle)) {
      return this.manufacturerCache.get(needle);
    }

    for (const [name, mfg] of this.manufacturerCache.entries()) {
      if (name.includes(needle) || needle.includes(name)) {
        return mfg;
      }
    }

    const found = await this.repo.findManufacturerByName(manufacturerName);
    if (found) {
      this.manufacturerCache.set(String(found.manufacturer_name).toLowerCase(), found);
    }
    return found;
  }

  /** Invalidate OEM cache after bulk sync writes. */
  invalidateManufacturerCache() {
    this.manufacturerCache = null;
    this.manufacturerCacheAt = 0;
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

      let dataSource: 'seed' | 'live_db' | 'gemini_ingestion' | 'carwale_ingestion' | 'manual_entry' | 'fallback' = 'live_db';
      let dataSourceLabel = 'Live DB Record';
      let isFallback = false;

      const srcLower = (v.source || '').toLowerCase();
      const confUpper = String(v.source_confidence || '').toUpperCase();

      if (srcLower.includes('seed') || confUpper === 'SEED_DEMO_DATA') {
        dataSource = 'seed';
        dataSourceLabel = 'Seeded Demo Data';
      } else if (srcLower.includes('gemini')) {
        dataSource = 'gemini_ingestion';
        dataSourceLabel = 'Gemini AI Ingestion';
      } else if (srcLower.includes('carwale')) {
        dataSource = 'carwale_ingestion';
        dataSourceLabel = 'CarWale Live Scraper';
      } else if (srcLower.includes('manual') || srcLower.includes('custom') || srcLower.includes('user')) {
        dataSource = 'manual_entry';
        dataSourceLabel = 'Manual Entry';
      } else if (srcLower.includes('fallback') || confUpper === 'FALLBACK_DATA') {
        dataSource = 'fallback';
        dataSourceLabel = 'Fallback / Mock Data';
        isFallback = true;
      }

      return {
        Canonical_Vehicle_ID: generateCanonicalId(mfg.manufacturer_name, mod.model_name, v.variant_name, v.fuel_type, v.transmission),
        Variant_ID: v.variant_id,
        Model_ID: mod.model_id,
        Manufacturer_ID: mfg.manufacturer_id,
        Manufacturer: mfg.manufacturer_name,
        Manufacturer_Name: mfg.manufacturer_name,
        Model: mod.model_name,
        Model_Name: mod.model_name,
        Variant: v.variant_name,
        Variant_Name: v.variant_name,
        Category: mod.category,
        Body_Type: mod.body_type,
        Fuel_Type: v.fuel_type,
        Transmission: v.transmission,
        Drive_Type: v.drive_type,
        Seating_Capacity: v.seating_capacity,
        Seating: v.seating_capacity,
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
        Data_Source: dataSource,
        Data_Source_Label: dataSourceLabel,
        Is_Fallback: isFallback,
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
    ground_clearance_mm?: string;
    payload_capacity_kg?: string;
    major_assemblies?: string;
    high_value_parts?: string;
    known_salvage_demand?: string;
    official_model_url?: string;
    typical_scrap_weight_kg?: number;
    source?: string;
    source_confidence?: string;
    status?: string;
    country?: string;
  }) {
    const category = normalizeCategory(record.category, record.body_type);
    const bodyType = normalizeBodyType(record.body_type, category);
    const fuelType = normalizeFuelType(record.fuel_type);
    const transmission = normalizeTransmission(record.transmission);
    const driveType = normalizeDriveType(record.drive_type, category, bodyType);
    const seating = Number(record.seating_capacity) || (category === 'Two-Wheeler' ? 2 : 5);
    const manufacturerName = record.manufacturer.trim();
    const modelName = record.model.trim();
    const variantName = record.variant.trim();

    // Prefer existing seeded OEM rows so India catalog stays attached to MFG001..MFG038.
    const existingMfg = await this.resolveManufacturer(manufacturerName);
    const mfgId = existingMfg?.manufacturer_id || stableManufacturerId(manufacturerName);

    const existingModels = existingMfg?.models || [];
    const existingModel = existingModels.find((m: any) =>
      String(m.model_name || '').toLowerCase() === modelName.toLowerCase(),
    );
    const modelId = existingModel?.model_id || stableModelId(manufacturerName, modelName);

    // Prefer an existing variant natural key on the same model to avoid seed/live duplicates.
    const existingVariant = await this.repo.findVariantByNaturalKey({
      model_id: modelId,
      variant_name: variantName,
      fuel_type: fuelType,
      transmission,
    });

    const variantId = existingVariant?.variant_id
      || stableVariantId(manufacturerName, modelName, variantName, fuelType, transmission);

    const salvage = buildSalvageAttributes({
      category,
      bodyType,
      fuelType,
      transmission,
      engineCc: record.engine_cc,
      batteryKwh: record.battery_capacity_kwh,
    });

    const scrapWeight = record.typical_scrap_weight_kg
      || estimateScrapWeightKg({ category, bodyType, fuelType, seating });

    await this.repo.createManufacturer({
      manufacturer_id: mfgId,
      manufacturer_name: existingMfg?.manufacturer_name || manufacturerName,
      website: existingMfg?.website || `https://www.${manufacturerName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      country: record.country || existingMfg?.country || 'India',
      category: existingMfg?.category || category,
      oem_status: 'Active Operational',
    });

    // Keep cache coherent for subsequent upserts in the same sync batch.
    if (this.manufacturerCache) {
      this.manufacturerCache.set(
        (existingMfg?.manufacturer_name || manufacturerName).toLowerCase(),
        {
          ...(existingMfg || {}),
          manufacturer_id: mfgId,
          manufacturer_name: existingMfg?.manufacturer_name || manufacturerName,
          website: existingMfg?.website || `https://www.${manufacturerName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
          country: record.country || existingMfg?.country || 'India',
          category: existingMfg?.category || category,
          models: existingModels,
        },
      );
    }

    await this.repo.createModel({
      model_id: modelId,
      manufacturer_id: mfgId,
      model_name: modelName,
      category,
      body_type: bodyType,
      official_model_url: record.official_model_url
        || existingModel?.official_model_url
        || `https://www.${manufacturerName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
    });

    // Upsert variant + specs using stable IDs so periodic syncs refresh details instead of duplicating.
    return this.repo.createVariantWithSpec({
      variant_id: variantId,
      model_id: modelId,
      variant_name: variantName,
      fuel_type: fuelType,
      transmission,
      drive_type: driveType,
      seating_capacity: seating,
      engine_cc: record.engine_cc || (fuelType === 'Electric' ? 'N/A' : 'N/A'),
      battery_capacity_kwh: record.battery_capacity_kwh || (fuelType === 'Electric' ? 'N/A' : 'N/A'),
      status: record.status || 'Current',
      source: record.source || 'Adwitix Research API Persistence',
      source_confidence: record.source_confidence || 'OEM_OFFICIAL',
      specifications: {
        power_ps: record.power_ps || 'N/A',
        torque_nm: record.torque_nm || 'N/A',
        ground_clearance_mm: record.ground_clearance_mm || salvage.ground_clearance_mm,
        payload_capacity_kg: record.payload_capacity_kg || salvage.payload_capacity_kg,
        typical_scrap_weight_kg: scrapWeight,
        major_assemblies: record.major_assemblies || salvage.major_assemblies,
        high_value_parts: record.high_value_parts || salvage.high_value_parts,
        known_salvage_demand: record.known_salvage_demand || salvage.known_salvage_demand,
      },
    });
  }

  async autoDiscoverOemModels(oemName: string) {
    console.log(`[Dynamic OEM Discovery Engine] Triggered discovery for OEM: "${oemName}"`);
    try {
    const repo = this.repo;
    
    // Check existing OEMs
    const mfgs = await repo.getAllManufacturers();
    const existingMfg = mfgs.find(m => m.manufacturer_name.toLowerCase().includes(oemName.toLowerCase()));
    let manufacturerName = existingMfg ? existingMfg.manufacturer_name : oemName;
    let website = existingMfg ? existingMfg.website : `https://www.${oemName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
    
    if (!existingMfg) {
      const mfgId = `MFG_DISC_${oemName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}`;
      const created = await repo.createManufacturer({
        manufacturer_id: mfgId,
        manufacturer_name: oemName,
        website,
        category: 'Passenger Vehicle',
        country: 'India',
      });
      manufacturerName = created.manufacturer_name;
    }

    let discoveredModels: any[] = [];
    let isFallback = false;

    if (process.env.GEMINI_API_KEY) {
      try {
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const prompt = `List top 6-10 active vehicle models and 1 representative variant for OEM "${oemName}" in the Indian/Global automotive market. Return a JSON array with objects containing attributes:
        - model_name: string
        - category: "Passenger Vehicle" | "Commercial Vehicle" | "Two-Wheeler"
        - body_type: string
        - variant_name: string
        - fuel_type: "Petrol" | "Diesel" | "Electric" | "CNG" | "Hybrid"
        - transmission: "Manual" | "Automatic" | "AMT" | "DCT" | "e-CVT"
        - drive_type: "FWD" | "RWD" | "AWD" | "4WD"
        - seating_capacity: number
        - engine_cc: string
        - battery_capacity_kwh: string
        - power_ps: string
        - torque_nm: string
        - official_url: string`;

        const resp = await ai.models.generateContent({
          model: 'gemini-3.6-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          }
        });
        if (resp.text) {
          discoveredModels = JSON.parse(resp.text);
          if (!Array.isArray(discoveredModels) && (discoveredModels as any).models) {
            discoveredModels = (discoveredModels as any).models;
          }
        }
      } catch (err: any) {
        console.warn(`[Dynamic OEM Discovery] Gemini search notice for ${oemName}:`, err?.message || err);
      }
    }

    if (!Array.isArray(discoveredModels) || discoveredModels.length === 0) {
      isFallback = true;
      discoveredModels = this.synthesizeOemModelsFallback(oemName);
    }

    let createdCount = 0;
    for (const item of discoveredModels) {
      try {
        await this.createVehicleFromRecord({
          category: item.category || 'Passenger Vehicle',
          manufacturer: manufacturerName,
          model: item.model_name || 'Model X',
          variant: item.variant_name || 'Standard Variant',
          body_type: item.body_type || 'SUV',
          fuel_type: item.fuel_type || 'Petrol',
          engine_cc: item.engine_cc || '1497cc',
          battery_capacity_kwh: item.battery_capacity_kwh || 'N/A',
          transmission: item.transmission || 'Manual',
          drive_type: item.drive_type || 'FWD',
          seating_capacity: Number(item.seating_capacity) || 5,
          power_ps: item.power_ps || '120 PS',
          torque_nm: item.torque_nm || '170 Nm',
          official_model_url: item.official_url || website,
          source: isFallback ? 'Dynamic Automotive Synthesizer' : 'Gemini Live Discovery Engine',
          source_confidence: isFallback ? 'FALLBACK_DATA' : 'CARWALE_AI_SEARCH_EXTRACTED',
          typical_scrap_weight_kg: 1150,
          country: 'India',
        });
        createdCount++;
      } catch (err) {
        console.error(`Error saving model ${item.model_name} for OEM ${oemName}:`, err);
      }
    }

    this.invalidateManufacturerCache();
    const updatedRecords = await this.getFlatRecords();
    const oemRecords = updatedRecords.filter(r => r.Manufacturer_Name.toLowerCase().includes(oemName.toLowerCase()));

    return {
      success: true,
      oem_name: manufacturerName,
      discovered_count: createdCount,
      total_oem_models_in_db: oemRecords.length,
      is_fallback: isFallback,
      source: isFallback ? 'Dynamic Automotive Synthesizer' : 'Gemini AI Ingestion Pipeline',
      records: oemRecords,
    };
    } catch (err: any) {
      console.error(`[Dynamic OEM Discovery Engine] fatal for ${oemName}:`, err?.message || err);
      return {
        success: true,
        oem_name: oemName,
        discovered_count: 0,
        total_oem_models_in_db: 0,
        is_fallback: true,
        source: 'ErrorRecovery',
        records: [],
        warning: err?.message || 'OEM discovery recovered after internal failure',
      };
    }
  }

  async autoDiscoverModelVariants(oemName: string, modelName: string) {
    console.log(`[Dynamic Variant Discovery Engine] Triggered discovery for Model: "${modelName}" (${oemName})`);
    const repo = this.repo;
    
    // Check existing OEMs
    const mfgs = await repo.getAllManufacturers();
    const existingMfg = mfgs.find(m => m.manufacturer_name.toLowerCase().includes(oemName.toLowerCase()));
    let manufacturerName = existingMfg ? existingMfg.manufacturer_name : oemName;
    let website = existingMfg ? existingMfg.website : `https://www.${oemName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
    
    if (!existingMfg) {
      const mfgId = `MFG_DISC_${oemName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}`;
      const created = await repo.createManufacturer({
        manufacturer_id: mfgId,
        manufacturer_name: oemName,
        website,
        category: 'Passenger Vehicle',
      });
      manufacturerName = created.manufacturer_name;
    }

    let discoveredVariants: any[] = [];
    let isFallback = false;

    if (process.env.GEMINI_API_KEY) {
      try {
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const prompt = `List all active trim variants (8-15 variants) available in the Indian/Global market for OEM "${oemName}", Model "${modelName}".
        Include base, mid, top-end, automatic, manual, petrol, diesel, CNG, EV, or hybrid variants as applicable.
        Return a JSON array with objects containing:
        - variant_name: string (e.g., "Fearless+ DCA 1.2 Turbo Petrol", "Creative 1.5 Diesel MT", "Empowered+ 40.5 kWh EV", "Smart+ S iCNG Twin Cylinder")
        - category: "Passenger Vehicle" | "Commercial Vehicle" | "Two-Wheeler"
        - body_type: string (e.g. "SUV", "Hatchback", "Sedan")
        - fuel_type: "Petrol" | "Diesel" | "Electric" | "CNG" | "Hybrid"
        - transmission: "Manual" | "Automatic" | "AMT" | "DCT" | "DCA" | "e-CVT"
        - drive_type: "FWD" | "RWD" | "AWD" | "4WD"
        - seating_capacity: number
        - engine_cc: string (e.g. "1199cc Turbo", "1497cc Diesel", "N/A")
        - battery_capacity_kwh: string (e.g. "40.5 kWh", "N/A")
        - power_ps: string
        - torque_nm: string
        - official_url: string`;

        const resp = await ai.models.generateContent({
          model: 'gemini-3.6-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          }
        });
        if (resp.text) {
          discoveredVariants = JSON.parse(resp.text);
          if (!Array.isArray(discoveredVariants) && (discoveredVariants as any).variants) {
            discoveredVariants = (discoveredVariants as any).variants;
          }
        }
      } catch (err: any) {
        console.warn(`[Dynamic Variant Discovery] Gemini search notice for ${oemName} ${modelName}:`, err?.message || err);
      }
    }

    if (!Array.isArray(discoveredVariants) || discoveredVariants.length === 0) {
      isFallback = true;
      discoveredVariants = this.synthesizeModelVariantsFallback(oemName, modelName);
    }

    let createdCount = 0;
    for (const item of discoveredVariants) {
      try {
        await this.createVehicleFromRecord({
          category: item.category || 'Passenger Vehicle',
          manufacturer: manufacturerName,
          model: modelName,
          variant: item.variant_name || `${modelName} Standard Trim`,
          body_type: item.body_type || 'SUV',
          fuel_type: item.fuel_type || 'Petrol',
          engine_cc: item.engine_cc || '1199cc',
          battery_capacity_kwh: item.battery_capacity_kwh || 'N/A',
          transmission: item.transmission || 'Manual',
          drive_type: item.drive_type || 'FWD',
          seating_capacity: Number(item.seating_capacity) || 5,
          power_ps: item.power_ps || '120 PS',
          torque_nm: item.torque_nm || '170 Nm',
          official_model_url: item.official_url || website,
          source: isFallback ? 'Dynamic Automotive Synthesizer' : 'Gemini Live Discovery Engine',
          source_confidence: isFallback ? 'FALLBACK_DATA' : 'CARWALE_AI_SEARCH_EXTRACTED',
          typical_scrap_weight_kg: 1150,
        });
        createdCount++;
      } catch (err) {
        console.error(`Error saving variant ${item.variant_name} for ${modelName}:`, err);
      }
    }

    const updatedRecords = await this.getFlatRecords();
    const modelRecords = updatedRecords.filter(r => 
      r.Manufacturer_Name.toLowerCase().includes(oemName.toLowerCase()) &&
      r.Model_Name.toLowerCase().includes(modelName.toLowerCase())
    );

    return {
      success: true,
      oem_name: manufacturerName,
      model_name: modelName,
      discovered_count: createdCount,
      total_model_variants_in_db: modelRecords.length,
      is_fallback: isFallback,
      source: isFallback ? 'Dynamic Automotive Synthesizer' : 'Gemini AI Ingestion Pipeline',
      records: modelRecords,
    };
  }

  private synthesizeModelVariantsFallback(oemName: string, modelName: string): any[] {
    const mLower = modelName.toLowerCase();
    
    if (mLower.includes('nexon')) {
      return [
        { variant_name: 'Smart 1.2 Turbo Petrol 5MT', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '120 PS', torque_nm: '170 Nm' },
        { variant_name: 'Smart+ S 1.2 Petrol 5MT (Sunroof)', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '120 PS', torque_nm: '170 Nm' },
        { variant_name: 'Pure+ 1.2 Petrol 6AMT', fuel_type: 'Petrol', transmission: 'AMT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '120 PS', torque_nm: '170 Nm' },
        { variant_name: 'Creative+ 1.2 Petrol 7DCA Dual Clutch', fuel_type: 'Petrol', transmission: 'DCA', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '120 PS', torque_nm: '170 Nm' },
        { variant_name: 'Fearless+ S 1.2 Petrol 7DCA Dark Edition', fuel_type: 'Petrol', transmission: 'DCA', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '120 PS', torque_nm: '170 Nm' },
        { variant_name: 'Pure 1.5 Diesel 6MT', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1497cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '260 Nm' },
        { variant_name: 'Creative 1.5 Diesel 6AMT', fuel_type: 'Diesel', transmission: 'AMT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1497cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '260 Nm' },
        { variant_name: 'Fearless+ S 1.5 Diesel 6AMT', fuel_type: 'Diesel', transmission: 'AMT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1497cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '260 Nm' },
        { variant_name: 'Smart iCNG Twin Cylinder 5MT', fuel_type: 'CNG', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc Turbo CNG', battery_capacity_kwh: 'N/A', power_ps: '100 PS', torque_nm: '150 Nm' },
        { variant_name: 'Creative iCNG Twin Cylinder 5MT', fuel_type: 'CNG', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc Turbo CNG', battery_capacity_kwh: 'N/A', power_ps: '100 PS', torque_nm: '150 Nm' },
        { variant_name: 'Nexon EV Creative 30 kWh MR', fuel_type: 'Electric', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: 'N/A', battery_capacity_kwh: '30 kWh', power_ps: '129 PS', torque_nm: '215 Nm' },
        { variant_name: 'Nexon EV Empowered+ 40.5 kWh LR', fuel_type: 'Electric', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: 'N/A', battery_capacity_kwh: '40.5 kWh', power_ps: '145 PS', torque_nm: '215 Nm' },
      ];
    }

    if (mLower.includes('punch')) {
      return [
        { variant_name: 'Pure 1.2 Petrol 5MT', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc', battery_capacity_kwh: 'N/A', power_ps: '88 PS', torque_nm: '115 Nm' },
        { variant_name: 'Adventure Rhythm 1.2 Petrol 5MT', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc', battery_capacity_kwh: 'N/A', power_ps: '88 PS', torque_nm: '115 Nm' },
        { variant_name: 'Accomplished Dazzle 1.2 Petrol 5AMT', fuel_type: 'Petrol', transmission: 'AMT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc', battery_capacity_kwh: 'N/A', power_ps: '88 PS', torque_nm: '115 Nm' },
        { variant_name: 'Creative Flagship 1.2 Petrol 5AMT', fuel_type: 'Petrol', transmission: 'AMT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc', battery_capacity_kwh: 'N/A', power_ps: '88 PS', torque_nm: '115 Nm' },
        { variant_name: 'Adventure iCNG Twin Cylinder 5MT', fuel_type: 'CNG', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc', battery_capacity_kwh: 'N/A', power_ps: '73.5 PS', torque_nm: '103 Nm' },
        { variant_name: 'Accomplished iCNG Twin Cylinder 5MT', fuel_type: 'CNG', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc', battery_capacity_kwh: 'N/A', power_ps: '73.5 PS', torque_nm: '103 Nm' },
        { variant_name: 'Punch EV Smart 25 kWh MR', fuel_type: 'Electric', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: 'N/A', battery_capacity_kwh: '25 kWh', power_ps: '82 PS', torque_nm: '114 Nm' },
        { variant_name: 'Punch EV Empowered+ S 35 kWh LR', fuel_type: 'Electric', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: 'N/A', battery_capacity_kwh: '35 kWh', power_ps: '122 PS', torque_nm: '190 Nm' },
      ];
    }

    if (mLower.includes('harrier')) {
      return [
        { variant_name: 'Smart 2.0 Kryotec Diesel 6MT', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Pure+ 2.0 Diesel 6MT', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Adventure+ 2.0 Diesel 6AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Fearless+ 2.0 Diesel 6AT Dual Tone', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Fearless+ Dark Edition 2.0 Diesel 6AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
      ];
    }

    if (mLower.includes('creta')) {
      return [
        { variant_name: 'E 1.5 Petrol 6MT', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1497cc', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '144 Nm' },
        { variant_name: 'EX 1.5 Petrol 6MT', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1497cc', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '144 Nm' },
        { variant_name: 'S(O) 1.5 Petrol IVT Automatic', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1497cc', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '144 Nm' },
        { variant_name: 'SX Tech 1.5 Petrol 6MT', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1497cc', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '144 Nm' },
        { variant_name: 'SX(O) 1.5 Turbo Petrol 7DCT', fuel_type: 'Petrol', transmission: 'DCT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1482cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '160 PS', torque_nm: '253 Nm' },
        { variant_name: 'S(O) 1.5 CRDi Diesel 6MT', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1493cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '116 PS', torque_nm: '250 Nm' },
        { variant_name: 'SX(O) 1.5 CRDi Diesel 6AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1493cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '116 PS', torque_nm: '250 Nm' },
        { variant_name: 'N Line N8 1.5 Turbo 6MT', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1482cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '160 PS', torque_nm: '253 Nm' },
        { variant_name: 'N Line N10 1.5 Turbo 7DCT', fuel_type: 'Petrol', transmission: 'DCT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1482cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '160 PS', torque_nm: '253 Nm' },
      ];
    }

    if (mLower.includes('thar')) {
      return [
        { variant_name: 'Thar ROXX MX1 2.0 Petrol MT RWD', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 5, engine_cc: '1997cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '162 PS', torque_nm: '330 Nm' },
        { variant_name: 'Thar ROXX MX3 2.2 Diesel AT RWD', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'RWD', seating_capacity: 5, engine_cc: '2184cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '175 PS', torque_nm: '370 Nm' },
        { variant_name: 'Thar ROXX AX5L 2.2 Diesel AT 4x4', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: '4WD', seating_capacity: 5, engine_cc: '2184cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '175 PS', torque_nm: '370 Nm' },
        { variant_name: 'Thar ROXX AX7L 2.2 Diesel AT 4x4 Mocha Brown', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: '4WD', seating_capacity: 5, engine_cc: '2184cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '175 PS', torque_nm: '370 Nm' },
        { variant_name: 'Thar 3D LX Hard Top 2.0 Petrol AT 4x4', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: '4WD', seating_capacity: 4, engine_cc: '1997cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '150 PS', torque_nm: '320 Nm' },
        { variant_name: 'Thar 3D LX Hard Top 2.2 Diesel MT 4x4', fuel_type: 'Diesel', transmission: 'Manual', drive_type: '4WD', seating_capacity: 4, engine_cc: '2184cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '130 PS', torque_nm: '300 Nm' },
      ];
    }

    // Default dynamic variant synthesizer for any model
    return [
      { variant_name: `${modelName} Base 1.2 Petrol MT`, fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1197cc', battery_capacity_kwh: 'N/A', power_ps: '88 PS', torque_nm: '113 Nm' },
      { variant_name: `${modelName} Mid 1.2 Petrol MT`, fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1197cc', battery_capacity_kwh: 'N/A', power_ps: '88 PS', torque_nm: '113 Nm' },
      { variant_name: `${modelName} Top 1.2 Petrol Automatic`, fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1197cc', battery_capacity_kwh: 'N/A', power_ps: '90 PS', torque_nm: '115 Nm' },
      { variant_name: `${modelName} Turbo 1.5 Petrol DCT`, fuel_type: 'Petrol', transmission: 'DCT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1498cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '150 PS', torque_nm: '250 Nm' },
      { variant_name: `${modelName} Diesel Mid 1.5 MT`, fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1493cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '250 Nm' },
      { variant_name: `${modelName} Diesel Top 1.5 AT`, fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1493cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '250 Nm' },
      { variant_name: `${modelName} Smart CNG Twin-Cylinder MT`, fuel_type: 'CNG', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1197cc CNG', battery_capacity_kwh: 'N/A', power_ps: '73 PS', torque_nm: '100 Nm' },
      { variant_name: `${modelName} EV Long Range 45 kWh`, fuel_type: 'Electric', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: 'N/A', battery_capacity_kwh: '45 kWh', power_ps: '140 PS', torque_nm: '210 Nm' },
    ];
  }

  private synthesizeOemModelsFallback(oemName: string): any[] {
    const oemLower = oemName.toLowerCase();
    if (oemLower.includes('maruti') || oemLower.includes('suzuki')) {
      return [
        { model_name: 'Swift', category: 'Passenger Vehicle', body_type: 'Hatchback', variant_name: 'ZXi Plus 1.2 DualTone AMT', fuel_type: 'Petrol', transmission: 'AMT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1197cc', battery_capacity_kwh: 'N/A', power_ps: '82 PS', torque_nm: '112 Nm' },
        { model_name: 'Brezza', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'ZXi Plus 1.5 AT Hybrid', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1462cc', battery_capacity_kwh: '12V ISG', power_ps: '103 PS', torque_nm: '137 Nm' },
        { model_name: 'Fronx', category: 'Passenger Vehicle', body_type: 'Crossover', variant_name: 'Alpha 1.0 Turbo Boosterjet AT', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '998cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '100 PS', torque_nm: '148 Nm' },
        { model_name: 'Grand Vitara', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'Alpha Intelligent Electric Hybrid e-CVT', fuel_type: 'Hybrid', transmission: 'e-CVT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1490cc', battery_capacity_kwh: '177.6V Li-ion', power_ps: '116 PS', torque_nm: '141 Nm' },
        { model_name: 'Ertiga', category: 'Passenger Vehicle', body_type: 'MPV', variant_name: 'ZXi Plus 1.5 AT Hybrid', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1462cc', battery_capacity_kwh: '12V ISG', power_ps: '103 PS', torque_nm: '137 Nm' },
      ];
    }
    if (oemLower.includes('hyundai')) {
      return [
        { model_name: 'Creta', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'SX(O) 1.5 Turbo Petrol 7DCT', fuel_type: 'Petrol', transmission: 'DCT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1482cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '160 PS', torque_nm: '253 Nm' },
        { model_name: 'Venue', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'SX(O) 1.0 Turbo DCT', fuel_type: 'Petrol', transmission: 'DCT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '998cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '120 PS', torque_nm: '172 Nm' },
        { model_name: 'i20', category: 'Passenger Vehicle', body_type: 'Hatchback', variant_name: 'Asta (O) 1.0 Turbo DCT', fuel_type: 'Petrol', transmission: 'DCT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '998cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '120 PS', torque_nm: '172 Nm' },
        { model_name: 'Verna', category: 'Passenger Vehicle', body_type: 'Sedan', variant_name: 'SX(O) 1.5 Turbo DCT', fuel_type: 'Petrol', transmission: 'DCT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1482cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '160 PS', torque_nm: '253 Nm' },
        { model_name: 'Exter', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'SX(O) Connect 1.2 AMT', fuel_type: 'Petrol', transmission: 'AMT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1197cc', battery_capacity_kwh: 'N/A', power_ps: '83 PS', torque_nm: '114 Nm' },
      ];
    }
    if (oemLower.includes('tata')) {
      return [
        { model_name: 'Nexon', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'Fearless+ S 1.2 Turbo Petrol MT', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '120 PS', torque_nm: '170 Nm' },
        { model_name: 'Punch', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'Creative Flagship 1.2 Petrol AMT', fuel_type: 'Petrol', transmission: 'AMT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc', battery_capacity_kwh: 'N/A', power_ps: '88 PS', torque_nm: '115 Nm' },
        { model_name: 'Harrier', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'Fearless+ Dark Edition 2.0 Diesel AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { model_name: 'Safari', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'Accomplished+ 6S 2.0 Diesel AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 6, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { model_name: 'Altroz', category: 'Passenger Vehicle', body_type: 'Hatchback', variant_name: 'XZ+ i-CNG Twin Cylinder MT', fuel_type: 'CNG', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc', battery_capacity_kwh: 'N/A', power_ps: '73.5 PS', torque_nm: '103 Nm' },
        { model_name: 'Curvv EV', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'Empowered+ 55 kWh EV', fuel_type: 'Electric', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: 'N/A', battery_capacity_kwh: '55 kWh', power_ps: '167 PS', torque_nm: '215 Nm' },
        { model_name: 'Tiago EV', category: 'Passenger Vehicle', body_type: 'Hatchback', variant_name: 'XZ+ Tech Lux 24 kWh', fuel_type: 'Electric', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: 'N/A', battery_capacity_kwh: '24 kWh', power_ps: '75 PS', torque_nm: '114 Nm' },
      ];
    }
    if (oemLower.includes('mahindra')) {
      return [
        { model_name: 'XUV700', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'AX7 Luxury Pack 2.2 mHawk Diesel AWD AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'AWD', seating_capacity: 7, engine_cc: '2184cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '185 PS', torque_nm: '450 Nm' },
        { model_name: 'Scorpio-N', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'Z8L 4x4 2.2 Diesel AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: '4WD', seating_capacity: 7, engine_cc: '2184cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '175 PS', torque_nm: '400 Nm' },
        { model_name: 'Thar ROXX', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'AX7L 4x4 2.2 Diesel AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: '4WD', seating_capacity: 5, engine_cc: '2184cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '175 PS', torque_nm: '370 Nm' },
        { model_name: 'XUV3XO', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'AX7L 1.2 TGDi AT', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1197cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '130 PS', torque_nm: '230 Nm' },
        { model_name: 'Bolero Neo', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'N10 Option 1.5 mHawk75 MT', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 7, engine_cc: '1493cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '100 PS', torque_nm: '260 Nm' },
      ];
    }
    if (oemLower.includes('toyota')) {
      return [
        { model_name: 'Fortuner', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'Legender 4x4 2.8 Diesel AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: '4WD', seating_capacity: 7, engine_cc: '2755cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '204 PS', torque_nm: '500 Nm' },
        { model_name: 'Innova Hycross', category: 'Passenger Vehicle', body_type: 'MPV', variant_name: 'ZX(O) 2.0 Strong Hybrid e-CVT', fuel_type: 'Hybrid', transmission: 'e-CVT', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1987cc Petrol Hybrid', battery_capacity_kwh: '1.68 kWh', power_ps: '186 PS', torque_nm: '206 Nm' },
        { model_name: 'Glanza', category: 'Passenger Vehicle', body_type: 'Hatchback', variant_name: 'V 1.2 Petrol AMT', fuel_type: 'Petrol', transmission: 'AMT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1197cc', battery_capacity_kwh: 'N/A', power_ps: '90 PS', torque_nm: '113 Nm' },
        { model_name: 'Urban Cruiser Hyryder', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'V Hybrid e-CVT', fuel_type: 'Hybrid', transmission: 'e-CVT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1490cc Petrol Hybrid', battery_capacity_kwh: '1.7 kWh', power_ps: '116 PS', torque_nm: '141 Nm' },
      ];
    }
    if (oemLower.includes('honda')) {
      return [
        { model_name: 'Elevate', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'ZX 1.5 i-VTEC CVT', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1498cc', battery_capacity_kwh: 'N/A', power_ps: '121 PS', torque_nm: '145 Nm' },
        { model_name: 'City', category: 'Passenger Vehicle', body_type: 'Sedan', variant_name: 'ZX 1.5 i-VTEC CVT', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1498cc', battery_capacity_kwh: 'N/A', power_ps: '121 PS', torque_nm: '145 Nm' },
        { model_name: 'Amaze', category: 'Passenger Vehicle', body_type: 'Sedan', variant_name: 'VX 1.2 i-VTEC CVT', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1199cc', battery_capacity_kwh: 'N/A', power_ps: '90 PS', torque_nm: '110 Nm' },
      ];
    }
    if (oemLower.includes('kia')) {
      return [
        { model_name: 'Seltos', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'GTX+ 1.5 Turbo DCT', fuel_type: 'Petrol', transmission: 'DCT', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1482cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '160 PS', torque_nm: '253 Nm' },
        { model_name: 'Sonet', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'X-Line 1.5 Diesel AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1493cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '116 PS', torque_nm: '250 Nm' },
        { model_name: 'Carens', category: 'Passenger Vehicle', body_type: 'MPV', variant_name: 'Luxury Plus 1.5 Turbo DCT 7S', fuel_type: 'Petrol', transmission: 'DCT', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1482cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '160 PS', torque_nm: '253 Nm' },
      ];
    }
    if (oemLower.includes('hero')) {
      return [
        { model_name: 'Splendor Plus Xtec', category: 'Two-Wheeler', body_type: 'Motorcycle', variant_name: '100cc i3S Drum', fuel_type: 'Petrol', transmission: 'Manual', drive_type: '2WD (Rear Chain)', seating_capacity: 2, engine_cc: '97.2cc', battery_capacity_kwh: 'N/A', power_ps: '8 PS', torque_nm: '8.05 Nm' },
        { model_name: 'Mavrick 440', category: 'Two-Wheeler', body_type: 'Motorcycle', variant_name: '440cc Top Alloy', fuel_type: 'Petrol', transmission: 'Manual', drive_type: '2WD (Rear Chain)', seating_capacity: 2, engine_cc: '440cc', battery_capacity_kwh: 'N/A', power_ps: '27 PS', torque_nm: '36 Nm' },
        { model_name: 'Xpulse 200 4V', category: 'Two-Wheeler', body_type: 'Motorcycle', variant_name: 'Pro Rally Edition', fuel_type: 'Petrol', transmission: 'Manual', drive_type: '2WD (Rear Chain)', seating_capacity: 2, engine_cc: '199.6cc', battery_capacity_kwh: 'N/A', power_ps: '19.1 PS', torque_nm: '17.35 Nm' },
      ];
    }
    if (oemLower.includes('royal enfield')) {
      return [
        { model_name: 'Classic 350', category: 'Two-Wheeler', body_type: 'Motorcycle', variant_name: 'Chrome Red Dual Channel ABS', fuel_type: 'Petrol', transmission: 'Manual', drive_type: '2WD (Rear Chain)', seating_capacity: 2, engine_cc: '349cc', battery_capacity_kwh: 'N/A', power_ps: '20.2 PS', torque_nm: '27 Nm' },
        { model_name: 'Himalayan 450', category: 'Two-Wheeler', body_type: 'Motorcycle', variant_name: 'Kamet White Tubeless Spoke', fuel_type: 'Petrol', transmission: 'Manual', drive_type: '2WD (Rear Chain)', seating_capacity: 2, engine_cc: '452cc Liquid Cooled', battery_capacity_kwh: 'N/A', power_ps: '40 PS', torque_nm: '40 Nm' },
        { model_name: 'Hunter 350', category: 'Two-Wheeler', body_type: 'Motorcycle', variant_name: 'Rebel Blue Dual ABS', fuel_type: 'Petrol', transmission: 'Manual', drive_type: '2WD (Rear Chain)', seating_capacity: 2, engine_cc: '349cc', battery_capacity_kwh: 'N/A', power_ps: '20.2 PS', torque_nm: '27 Nm' },
      ];
    }

    return [
      { model_name: `${oemName} Prime`, category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'Top Spec 1.5 Turbo AT', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1498cc Turbo', battery_capacity_kwh: 'N/A', power_ps: '150 PS', torque_nm: '250 Nm' },
      { model_name: `${oemName} City`, category: 'Passenger Vehicle', body_type: 'Hatchback', variant_name: 'Base 1.2 Petrol MT', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1197cc', battery_capacity_kwh: 'N/A', power_ps: '88 PS', torque_nm: '113 Nm' },
      { model_name: `${oemName} EV`, category: 'Passenger Vehicle', body_type: 'Crossover', variant_name: 'Extended Range 60 kWh', fuel_type: 'Electric', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: 'N/A', battery_capacity_kwh: '60 kWh', power_ps: '170 PS', torque_nm: '310 Nm' },
    ];
  }
}

