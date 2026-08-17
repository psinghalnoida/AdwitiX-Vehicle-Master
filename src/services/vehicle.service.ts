import { VehicleRepository } from '../repositories/vehicle.repository';
import prisma from '../lib/prisma';
import { buildCanonicalFromFlatRecord, matchFreeTextToCanonicalIdentity, generateCanonicalId } from '../data/canonicalData';
import { normalizeBrandName } from '../utils/brandNormalizer';
import { parseExShowroomPriceInr, estimateDefaultExShowroomPrice } from '../utils/priceNormalizer';
import { FirebaseVehicleService } from './firebaseVehicle.service';
import { 
  CanonicalVehicleIdentity, 
  AssemblyMaster, 
  ScrapedVehicleInput, 
  ReconciliationResult, 
  ReconciliationItemResult 
} from '../types';

export class VehicleService {

  private repo: VehicleRepository;
  private firebaseService: FirebaseVehicleService;

  constructor() {
    this.repo = new VehicleRepository();
    this.firebaseService = new FirebaseVehicleService();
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

  async ensureAssembliesSeeded(): Promise<void> {
    try {
      const count = await prisma.assemblyMaster.count();
      if (count === 0) {
        console.log('⚡ [Vehicle Service] Initializing Assembly Master database table in MySQL...');
        const freshAssemblies = [
          {
            assembly_id: 'ASM-POWERTRAIN',
            assembly_code: 'ENG_POWERTRAIN',
            assembly_name: 'Powertrain & Internal Combustion Engine',
            category: 'Powertrain',
            description: 'Core engine block, cylinder head, fuel injection, and turbocharger system.',
            criticality: 'Critical',
            sub_assemblies: [
              { sub_assembly_id: 'SUB-POW-ENG', sub_assembly_code: 'CYL_BLOCK_HEAD', sub_assembly_name: 'Engine Cylinder Block, Crankshaft & Head Assembly', material_composition: 'Cast Iron / Aluminium Alloy / Forged Steel', evidence_type: 'Engine Block Stamped Serial / VIN Casting', salvage_factor: 0.85, evidence_verification_rule: 'Match engine block casting code with OEM vehicle master record.' },
              { sub_assembly_id: 'SUB-POW-TURBO', sub_assembly_code: 'TURBOCHARGER', sub_assembly_name: 'Turbocharger & Variable Geometry Turbine Unit', material_composition: 'Inconel Superalloy / Cast Steel', evidence_type: 'Turbine Serial Tag / QR Code', salvage_factor: 0.90, evidence_verification_rule: 'Verify turbine serial against OEM turbocharger registry.' },
              { sub_assembly_id: 'SUB-POW-INJ', sub_assembly_code: 'FUEL_INJECTION', sub_assembly_name: 'Common Rail High-Pressure Fuel Injection System', material_composition: 'Precision Stainless Steel / Solenoid Coils', evidence_type: 'Pump Barcode / Solenoid Code', salvage_factor: 0.75, evidence_verification_rule: 'Scan high-pressure pump serial code and test pressure profile.' },
            ],
          },
          {
            assembly_id: 'ASM-EV-BATTERY',
            assembly_code: 'EV_HV_BATTERY',
            assembly_name: 'High-Voltage EV Traction Battery Pack',
            category: 'EV Battery & HV',
            description: 'High-voltage Lithium NMC/LFP battery pack, BMS controller, and cold plates.',
            criticality: 'Critical',
            sub_assemblies: [
              { sub_assembly_id: 'SUB-EV-CELLS', sub_assembly_code: 'LITHIUM_STACK', sub_assembly_name: 'Lithium-Ion NMC / LFP Battery Cell Modules & Busbars', material_composition: 'Lithium NMC / LFP Cells, Copper Busbars, Thermal Gel', evidence_type: 'Laser-Engraved Module QR Tag', salvage_factor: 0.95, evidence_verification_rule: 'Verify BMS cell voltage telemetry & laser QR tag on aluminum enclosure.' },
              { sub_assembly_id: 'SUB-EV-BMS', sub_assembly_code: 'BMS_CONTROLLER', sub_assembly_name: 'Battery Management System (BMS) & HV Contactors', material_composition: 'Automotive PCB, HV Relays, Microchip Controller', evidence_type: 'BMS ECU Hardware UUID', salvage_factor: 0.88, evidence_verification_rule: 'Query BMS CAN-bus diagnostic ID and verify firmware checksum.' },
            ],
          },
          {
            assembly_id: 'ASM-TRANSMISSION',
            assembly_code: 'TRN_DRIVETRAIN',
            assembly_name: 'Transmission & Drivetrain Assembly',
            category: 'Transmission',
            description: 'Manual, Automatic, DCT, or e-CVT gearbox and mechatronics unit.',
            criticality: 'High',
            sub_assemblies: [
              { sub_assembly_id: 'SUB-TRN-GBX', sub_assembly_code: 'GEARBOX_CASING', sub_assembly_name: 'Gearbox Housing, Shafts & Gear Sets', material_composition: 'Aluminium Die-Cast Casing / High-Torque Alloy Gears', evidence_type: 'Gearbox Housing Stamped Number', salvage_factor: 0.80, evidence_verification_rule: 'Match transmission housing serial number to master VIN registry.' },
              { sub_assembly_id: 'SUB-TRN-MECHA', sub_assembly_code: 'AMT_MECHATRONIC', sub_assembly_name: 'AMT / DCT Hydraulic Mechatronic Actuator Unit', material_composition: 'Hydraulic Solenoid Valves, Pump & Control Module', evidence_type: 'Actuator Barcode Label', salvage_factor: 0.92, evidence_verification_rule: 'Read actuator diagnostic memory block via OBD-II protocol.' },
            ],
          },
          {
            assembly_id: 'ASM-ELECTRICAL-ECU',
            assembly_code: 'ELC_CONTROL_UNITS',
            assembly_name: 'Electrical Harness, ECUs & Catalyst',
            category: 'Electrical & ECUs',
            description: 'Main Engine ECU, harness modules, and Catalytic Converter / DPF assembly.',
            criticality: 'High',
            sub_assemblies: [
              { sub_assembly_id: 'SUB-ECU-MAIN', sub_assembly_code: 'MAIN_ECU', sub_assembly_name: 'Engine / Vehicle Control Unit (ECU/VCU)', material_composition: 'Multi-layer Printed Circuit Board in Sealed Case', evidence_type: 'ECU Part Number & EEPROM Checksum', salvage_factor: 0.85, evidence_verification_rule: 'Verify ECU hardware serial & EEPROM checksum with OEM flash memory.' },
              { sub_assembly_id: 'SUB-CAT-CONVERTER', sub_assembly_code: 'CAT_CONVERTER', sub_assembly_name: 'Catalytic Converter / Diesel Particulate Filter (DPF)', material_composition: 'Platinum, Palladium, Rhodium Honeycomb Monolith', evidence_type: 'Exhaust Canister Laser-Engraved Serial', salvage_factor: 0.98, evidence_verification_rule: 'Check PGM precious metal substrate mass tag for RecoV evidence engine valuation.' },
            ],
          },
        ];

        for (const asm of freshAssemblies) {
          const { sub_assemblies, ...asmData } = asm;
          await prisma.assemblyMaster.upsert({
            where: { assembly_id: asmData.assembly_id },
            update: {},
            create: asmData,
          });

          for (const sub of sub_assemblies) {
            await prisma.subAssemblyMaster.upsert({
              where: { sub_assembly_id: sub.sub_assembly_id },
              update: {},
              create: {
                ...sub,
                assembly_id: asmData.assembly_id,
              },
            });
          }
        }
      }
    } catch (err) {
      console.warn('ensureAssembliesSeeded notice:', (err as Error).message);
    }
  }

  async getAssemblyMaster(): Promise<AssemblyMaster[]> {
    try {
      await this.ensureAssembliesSeeded();
      const records = await prisma.assemblyMaster.findMany({
        include: {
          sub_assemblies: true,
        },
      });
      return records as any;
    } catch (err) {
      console.warn('getAssemblyMaster query error:', (err as Error).message);
      return [];
    }
  }

  async getVariantAssemblyBreakdown(variantId: string) {
    const flatRecords = await this.getFlatRecords();
    const found = flatRecords.find(r => r.Variant_ID === variantId);
    const allAssemblies = await this.getAssemblyMaster();

    const assemblies = allAssemblies.map(asm => {
      let activeSub = asm.sub_assemblies || [];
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
    const models = await this.repo.getAllModels();

    const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    const flatRecords: any[] = [];
    const coveredModelKeys = new Set<string>();

    variants.forEach(v => {
      const mod = v.model;
      const mfg = mod.manufacturer;
      const spec = v.specifications;

      if (mod && mfg) {
        coveredModelKeys.add(`${norm(mfg.manufacturer_name)}_${norm(mod.model_name)}`);
      }

      let dataSource: 'seed' | 'live_db' | 'gemini_ingestion' | 'carwale_ingestion' | 'manual_entry' | 'fallback' = 'live_db';
      let dataSourceLabel = 'Live DB Record';
      let isFallback = false;

      const srcLower = (v.source || '').toLowerCase();
      const confUpper = String((v as any).source_confidence || '').toUpperCase();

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

      const defaultPrice = estimateDefaultExShowroomPrice(mod.category, mod.body_type, mod.model_name, v.fuel_type, mfg.manufacturer_name);
      const exShowroomInr = parseExShowroomPriceInr((v as any).ex_showroom_price_inr || (v as any).price_ex_showroom || (v as any).Ex_Showroom_Price_INR || (spec as any)?.ex_showroom_price_inr || (mod as any)?.price_range, defaultPrice);

      flatRecords.push({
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
        Source_Confidence: ((v as any).source_confidence as any) || 'OEM_OFFICIAL',
        Data_Source: dataSource,
        Data_Source_Label: dataSourceLabel,
        Is_Fallback: isFallback,
        Major_Assemblies: spec?.major_assemblies || 'N/A',
        High_Value_Parts: spec?.high_value_parts || 'N/A',
        Known_Salvage_Demand: spec?.known_salvage_demand || 'Medium',
        Ex_Showroom_Price_INR: exShowroomInr,
      });
    });

    models.forEach(mod => {
      const mfg = mod.manufacturer;
      const mfgName = mfg?.manufacturer_name || 'OEM';
      const modelKey = `${norm(mfgName)}_${norm(mod.model_name)}`;

      if (!coveredModelKeys.has(modelKey)) {
        coveredModelKeys.add(modelKey);

        const isEv = mod.body_type?.toLowerCase().includes('ev') || mod.model_name.toLowerCase().includes('ev') || mod.model_name.toLowerCase().includes('ioniq');
        const fuelType = isEv ? 'Electric' : 'Petrol';
        const defaultModelPrice = estimateDefaultExShowroomPrice(mod.category, mod.body_type, mod.model_name, fuelType, mfgName);
        const modelExShowroom = parseExShowroomPriceInr((mod as any)?.ex_showroom_price_inr || (mod as any)?.price_range, defaultModelPrice);

        flatRecords.push({
          Canonical_Vehicle_ID: generateCanonicalId(mfgName, mod.model_name, `${mod.model_name} Standard`, 'Petrol', 'Manual'),
          Variant_ID: `VAR_BASE_${mod.model_id}`,
          Model_ID: mod.model_id,
          Manufacturer_ID: mfg?.manufacturer_id || 'MFG_GENERIC',
          Manufacturer_Name: mfgName,
          Model_Name: mod.model_name,
          Variant_Name: `${mod.model_name} Standard / Base`,
          Category: mod.category || 'Passenger Vehicle',
          Body_Type: mod.body_type || 'SUV',
          Fuel_Type: fuelType,
          Transmission: 'Manual / Auto',
          Drive_Type: 'FWD',
          Seating_Capacity: 5,
          Engine_CC: isEv ? 'N/A' : '1197 cc',
          Battery_Capacity_kWh: mod.model_name.toLowerCase().includes('ioniq') ? '72.6 kWh' : 'N/A',
          Power_PS: '110 PS',
          Torque_Nm: '145 Nm',
          Ground_Clearance_mm: '180 mm',
          Payload_Capacity_kg: '480 kg',
          Typical_Scrap_Weight_kg: 1200,
          Status: 'Current',
          Official_Model_URL: mod.official_model_url,
          Source: 'Live Database Model Master',
          Source_Confidence: 'OEM_OFFICIAL',
          Data_Source: 'live_db',
          Data_Source_Label: 'Live DB Model Record',
          Is_Fallback: false,
          Major_Assemblies: 'Powertrain, Transmission, Chassis',
          High_Value_Parts: 'Engine Block, Transmission Casing',
          Known_Salvage_Demand: 'Medium',
          Ex_Showroom_Price_INR: modelExShowroom,
        });
      }
    });

    const uniqueMap = new Map<string, any>();
    flatRecords.forEach(r => {
      const mfgName = r.Manufacturer_Name || r.Manufacturer || '';
      const modelName = r.Model_Name || r.Model || '';
      const varName = r.Variant_Name || r.Variant || '';
      const key = `${norm(mfgName)}_${norm(modelName)}_${norm(varName)}`;
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, r);
      }
    });

    if (uniqueMap.size === 0) {
      console.log('⚡ [Vehicle Service] Local DB empty or unavailable. Reading fallback vehicle dataset directly from Firebase Firestore...');
      const firestoreRecords = await this.firebaseService.getVehicleRecords();
      return firestoreRecords;
    }

    return Array.from(uniqueMap.values());
  }

  async getAllManufacturers() {
    return this.repo.getAllManufacturers();
  }

  async getFormattedManufacturers() {
    const mfgs = await this.repo.getAllManufacturers();
    const map = new Map<string, any>();
    mfgs.forEach(m => {
      const cleanName = normalizeBrandName(m.manufacturer_name);
      if (!map.has(cleanName)) {
        map.set(cleanName, {
          Manufacturer_ID: m.manufacturer_id,
          Manufacturer_Name: cleanName,
          Website: m.website,
          Country: m.country,
          Category: m.category,
          Active_Models_Count: m.models ? m.models.length : 0,
          OEM_Status: m.oem_status,
        });
      } else {
        const existing = map.get(cleanName);
        existing.Active_Models_Count += (m.models ? m.models.length : 0);
      }
    });
    return Array.from(map.values());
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
    return variants.map(v => {
      const defaultPrice = estimateDefaultExShowroomPrice(v.model?.category, v.model?.body_type, v.model?.model_name, v.fuel_type, v.model?.manufacturer?.manufacturer_name);
      const exShowroom = parseExShowroomPriceInr((v as any).ex_showroom_price_inr || (v as any).price_ex_showroom || (v as any).Ex_Showroom_Price_INR || (v.specifications as any)?.ex_showroom_price_inr || (v.model as any)?.price_range, defaultPrice);

      return {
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
        Source_Confidence: ((v as any).source_confidence as any) || 'OEM_OFFICIAL',
        Ex_Showroom_Price_INR: exShowroom,
        Price_Ex_Showroom: (v as any).price_ex_showroom || (v as any).Ex_Showroom_Price_INR,
      };
    });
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
      Ex_Showroom_Price_INR: parseExShowroomPriceInr((s as any).ex_showroom_price_inr || (s as any).Ex_Showroom_Price_INR, 0),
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
    const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    const allMfgs = await this.repo.getAllManufacturers();
    const existingMfg = allMfgs.find(m => norm(m.manufacturer_name) === norm(record.manufacturer));
    const mfgId = existingMfg ? existingMfg.manufacturer_id : `MFG_CUST_${record.manufacturer.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}`;

    const allModels = await this.repo.getAllModels();
    const existingModel = allModels.find(m => norm(m.model_name) === norm(record.model) && (m.manufacturer_id === mfgId || norm((m as any).manufacturer?.manufacturer_name) === norm(record.manufacturer)));
    const modelId = existingModel ? existingModel.model_id : `MOD_CUST_${record.model.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}`;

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

  /**
   * Compares newly scraped vehicle data against existing records.
   * - Appends new variants if they do not exist yet.
   * - For existing variants, updates ONLY the fields with higher 'SourceConfidence' or fills missing/empty fields if confidence is equal.
   * - Prevents duplicate or stale entries by retaining higher-confidence existing fields.
   */
  async reconcileAndMergeScrapedData(
    scrapedData: ScrapedVehicleInput | ScrapedVehicleInput[]
  ): Promise<ReconciliationResult> {
    const items = Array.isArray(scrapedData) ? scrapedData : [scrapedData];
    console.log(`[Reconciliation Engine] Beginning reconciliation for ${items.length} scraped vehicle records...`);

    const CONFIDENCE_RANKS: Record<string, number> = {
      'OEM_OFFICIAL': 4,
      'CARWALE_DIRECT': 3,
      'CARWALE_AI_SEARCH_EXTRACTED': 2,
      'THIRD_PARTY_SCRAPER': 2,
      'UNVERIFIED_SOURCE': 1,
      'SEED_DEMO_DATA': 1,
      'FALLBACK_DATA': 0,
    };

    const details: ReconciliationItemResult[] = [];
    let appendedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;

    const norm = (str?: string) => (str || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '');

    for (const item of items) {
      const oemName = (item.manufacturer || '').trim();
      const modelName = (item.model || '').trim();
      const variantName = (item.variant || '').trim();

      if (!oemName || !modelName || !variantName) {
        skippedCount++;
        details.push({
          oem_name: oemName || 'Unknown',
          model_name: modelName || 'Unknown',
          variant_name: variantName || 'Unknown',
          action: 'SKIPPED_NO_CHANGE',
          incoming_confidence: String(item.source_confidence || 'UNVERIFIED_SOURCE'),
          reason: 'Incomplete record: missing required manufacturer, model, or variant name.',
        });
        continue;
      }

      const existingRecords = await this.getFlatRecords();

      const oemClean = norm(oemName);
      const modelClean = norm(modelName);
      const variantClean = norm(variantName);

      // Match existing record by normalized OEM, Model, and Variant
      const existing = existingRecords.find(r => 
        norm(r.Manufacturer_Name) === oemClean &&
        norm(r.Model_Name) === modelClean &&
        norm(r.Variant_Name) === variantClean
      );

      const incomingConfidence = String(item.source_confidence || 'CARWALE_DIRECT');
      const incomingRank = CONFIDENCE_RANKS[incomingConfidence] ?? 1;

      if (!existing) {
        // APPEND NEW VARIANT
        try {
          const created = await this.createVehicleFromRecord({
            category: item.category || 'Passenger Vehicle',
            manufacturer: oemName,
            model: modelName,
            variant: variantName,
            body_type: item.body_type || 'SUV',
            fuel_type: item.fuel_type || 'Petrol',
            engine_cc: item.engine_cc || 'N/A',
            battery_capacity_kwh: item.battery_capacity_kwh || 'N/A',
            transmission: item.transmission || 'Manual',
            drive_type: item.drive_type || 'FWD',
            seating_capacity: Number(item.seating_capacity) || 5,
            power_ps: item.power_ps ? String(item.power_ps) : 'N/A',
            torque_nm: item.torque_nm ? String(item.torque_nm) : 'N/A',
            official_model_url: item.official_model_url,
            typical_scrap_weight_kg: Number(item.typical_scrap_weight_kg) || 1000,
            source: item.source || 'Adwitix Scraper Service Layer',
            source_confidence: incomingConfidence,
          });

          appendedCount++;
          details.push({
            oem_name: oemName,
            model_name: modelName,
            variant_name: variantName,
            action: 'APPENDED_NEW_VARIANT',
            variant_id: created?.variant_id || `VAR_${oemClean}_${modelClean}_${variantClean}`,
            incoming_confidence: incomingConfidence,
            reason: `No matching existing record found. Appended as new variant in database.`,
          });
        } catch (appendErr) {
          console.error(`[Reconciliation Engine] Error appending variant ${variantName}:`, appendErr);
          skippedCount++;
          details.push({
            oem_name: oemName,
            model_name: modelName,
            variant_name: variantName,
            action: 'SKIPPED_NO_CHANGE',
            incoming_confidence: incomingConfidence,
            reason: `Error creating new variant: ${(appendErr as Error).message}`,
          });
        }
      } else {
        // MATCH FOUND -> COMPARE CONFIDENCE & RECONCILE FIELDS
        const existingConfidence = String(existing.Source_Confidence || 'OEM_OFFICIAL');
        const existingRank = CONFIDENCE_RANKS[existingConfidence] ?? 1;

        const updatedFieldNames: string[] = [];
        const variantUpdates: Record<string, any> = {};
        const specUpdates: Record<string, any> = {};

        const evaluateField = (
          fieldLabel: string,
          incomingVal: any,
          existingVal: any,
          targetObject: Record<string, any>,
          dbKey: string
        ) => {
          if (incomingVal === undefined || incomingVal === null || incomingVal === '') return;
          const incStr = String(incomingVal).trim();
          if (incStr === 'N/A' || incStr === 'undefined' || incStr === 'null') return;

          const exStr = String(existingVal || '').trim();
          const isExEmpty = !existingVal || exStr === 'N/A' || exStr === 'undefined' || exStr === 'null' || exStr === '';

          if (incomingRank > existingRank) {
            if (incStr !== exStr) {
              targetObject[dbKey] = incomingVal;
              updatedFieldNames.push(`${fieldLabel}: '${exStr || 'N/A'}' → '${incStr}' [Higher Conf: ${incomingConfidence}]`);
            }
          } else if (incomingRank === existingRank) {
            if (isExEmpty && incStr !== exStr) {
              targetObject[dbKey] = incomingVal;
              updatedFieldNames.push(`${fieldLabel}: '${exStr || 'N/A'}' → '${incStr}' [Filled Empty]`);
            }
          }
          // If incomingRank < existingRank: Retain higher-confidence existing field!
        };

        // Evaluate spec fields
        evaluateField('Power_PS', item.power_ps, existing.Power_PS, specUpdates, 'power_ps');
        evaluateField('Torque_Nm', item.torque_nm, existing.Torque_Nm, specUpdates, 'torque_nm');
        evaluateField('Ground_Clearance_mm', item.ground_clearance_mm, existing.Ground_Clearance_mm, specUpdates, 'ground_clearance_mm');
        evaluateField('Payload_Capacity_kg', item.payload_capacity_kg, existing.Payload_Capacity_kg, specUpdates, 'payload_capacity_kg');
        evaluateField('Typical_Scrap_Weight_kg', item.typical_scrap_weight_kg, existing.Typical_Scrap_Weight_kg, specUpdates, 'typical_scrap_weight_kg');
        evaluateField('Major_Assemblies', item.major_assemblies, existing.Major_Assemblies, specUpdates, 'major_assemblies');
        evaluateField('High_Value_Parts', item.high_value_parts, existing.High_Value_Parts, specUpdates, 'high_value_parts');
        evaluateField('Known_Salvage_Demand', item.known_salvage_demand, existing.Known_Salvage_Demand, specUpdates, 'known_salvage_demand');

        // Evaluate variant core fields
        evaluateField('Engine_CC', item.engine_cc, existing.Engine_CC, variantUpdates, 'engine_cc');
        evaluateField('Battery_Capacity_kWh', item.battery_capacity_kwh, existing.Battery_Capacity_kWh, variantUpdates, 'battery_capacity_kwh');
        evaluateField('Fuel_Type', item.fuel_type, existing.Fuel_Type, variantUpdates, 'fuel_type');
        evaluateField('Transmission', item.transmission, existing.Transmission, variantUpdates, 'transmission');
        evaluateField('Drive_Type', item.drive_type, existing.Drive_Type, variantUpdates, 'drive_type');
        evaluateField('Seating_Capacity', item.seating_capacity, existing.Seating_Capacity, variantUpdates, 'seating_capacity');

        if (updatedFieldNames.length > 0) {
          if (incomingRank >= existingRank) {
            variantUpdates.source_confidence = incomingConfidence;
            if (item.source) {
              variantUpdates.source = item.source;
            }
          }

          if (existing.Variant_ID) {
            await this.repo.updateVariantFields(existing.Variant_ID, variantUpdates, specUpdates);
          }

          updatedCount++;
          details.push({
            oem_name: oemName,
            model_name: modelName,
            variant_name: variantName,
            action: 'FIELD_UPDATED',
            variant_id: existing.Variant_ID,
            incoming_confidence: incomingConfidence,
            existing_confidence: existingConfidence,
            updated_fields: updatedFieldNames,
            reason: `Updated ${updatedFieldNames.length} field(s) using higher/freshened confidence data.`,
          });
        } else {
          skippedCount++;
          const reasonMsg = incomingRank < existingRank
            ? `Retained higher-confidence existing record (${existingConfidence}, rank ${existingRank}) over incoming record (${incomingConfidence}, rank ${incomingRank}).`
            : `Existing record already has identical or superior field values (${existingConfidence}). No fields modified.`;

          details.push({
            oem_name: oemName,
            model_name: modelName,
            variant_name: variantName,
            action: 'SKIPPED_RETAINED_HIGHER_CONFIDENCE',
            variant_id: existing.Variant_ID,
            incoming_confidence: incomingConfidence,
            existing_confidence: existingConfidence,
            reason: reasonMsg,
          });
        }
      }
    }

    console.log(`[Reconciliation Engine] Finished: ${appendedCount} appended, ${updatedCount} updated, ${skippedCount} skipped/retained.`);

    return {
      success: true,
      total_processed: items.length,
      appended_count: appendedCount,
      updated_count: updatedCount,
      skipped_count: skippedCount,
      details,
      timestamp: new Date().toISOString(),
    };
  }


  async autoDiscoverOemModels(oemName: string) {
    console.log(`[Dynamic OEM Discovery Engine] Triggered discovery for OEM: "${oemName}"`);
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
        });
        createdCount++;
      } catch (err) {
        console.error(`Error saving model ${item.model_name} for OEM ${oemName}:`, err);
      }
    }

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

    if (mLower.includes('safari')) {
      return [
        { variant_name: 'Safari Smart 2.0L Diesel 6MT (7S)', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Pure 2.0L Diesel 6MT (7S)', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Pure Plus 2.0L Diesel 6MT (7S)', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Pure Plus S 2.0L Diesel 6MT (7S)', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Pure Plus S 2.0L Diesel AT (7S)', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Pure Plus S Dark Edition 2.0L Diesel 6MT', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Adventure 2.0L Diesel 6MT (7S)', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Adventure Plus 2.0L Diesel 6MT (7S)', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Adventure Plus 2.0L Diesel AT (7S)', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Adventure Plus A 2.0L Diesel AT (7S)', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Adventure Plus Dark Edition AT (7S)', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Accomplished 2.0L Diesel 6MT (7S)', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Accomplished DualTone 2.0L Diesel AT (7S)', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Accomplished Plus 2.0L Diesel 6MT (7S)', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Accomplished Plus 6S 2.0L Diesel AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 6, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Accomplished Plus 6S Dark Edition AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 6, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Accomplished Plus 7S Dark Edition AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 7, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
        { variant_name: 'Safari Accomplished Plus 6S Red Dark Edition AT', fuel_type: 'Diesel', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 6, engine_cc: '1956cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '170 PS', torque_nm: '350 Nm' },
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

    if (mLower.includes('ace') || mLower.includes('gold')) {
      return [
        { variant_name: 'Ace Gold Petrol Cx 0.7L 2-Cylinder', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '694cc', battery_capacity_kwh: 'N/A', power_ps: '30 PS', torque_nm: '55 Nm' },
        { variant_name: 'Ace Gold CNG 2.0 High Deck', fuel_type: 'CNG', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '694cc', battery_capacity_kwh: 'N/A', power_ps: '26 PS', torque_nm: '51 Nm' },
        { variant_name: 'Ace Gold Diesel Plus 800cc 2-Cylinder', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '800cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '20 PS', torque_nm: '45 Nm' },
        { variant_name: 'Ace EV Heavy Cargo 21.3 kWh', fuel_type: 'Electric', transmission: 'Automatic', drive_type: 'RWD', seating_capacity: 2, engine_cc: 'N/A', battery_capacity_kwh: '21.3 kWh', power_ps: '36 PS', torque_nm: '130 Nm' },
      ];
    }

    if (mLower.includes('bada dost') || mLower.includes('dost')) {
      return [
        { variant_name: 'Bada Dost i1 1.5L Diesel 2.8T', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '1478cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '70 PS', torque_nm: '160 Nm' },
        { variant_name: 'Bada Dost i2 1.5L Diesel 2.9T', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '1478cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '70 PS', torque_nm: '160 Nm' },
        { variant_name: 'Bada Dost i3 Plus 1.5L Diesel', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '1478cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '80 PS', torque_nm: '190 Nm' },
        { variant_name: 'Bada Dost i5 Heavy Load 3.8T Diesel', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '1478cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '80 PS', torque_nm: '190 Nm' },
        { variant_name: 'Bada Dost i4 CNG Dual Tank', fuel_type: 'CNG', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '1478cc CNG', battery_capacity_kwh: 'N/A', power_ps: '70 PS', torque_nm: '160 Nm' },
        { variant_name: 'Dost+ LS 1.5L Diesel 2.8T', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '1478cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '70 PS', torque_nm: '170 Nm' },
      ];
    }

    if (mLower.includes('intra')) {
      return [
        { variant_name: 'Intra V10 2-Cylinder 800cc Diesel', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '798cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '44 PS', torque_nm: '110 Nm' },
        { variant_name: 'Intra V30 Smart Loading 1.5L Diesel', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '1496cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '70 PS', torque_nm: '140 Nm' },
        { variant_name: 'Intra V50 High Payload 1.5L Diesel 1.5T', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '1496cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '80 PS', torque_nm: '190 Nm' },
        { variant_name: 'Intra V70 Heavy Duty 1.5L Diesel 1.7T', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '1496cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '80 PS', torque_nm: '190 Nm' },
      ];
    }

    if (mLower.includes('bolero') && (mLower.includes('pik') || mLower.includes('pickup') || mLower.includes('maxi'))) {
      return [
        { variant_name: 'Bolero Maxi Truck Plus 2.52L m2DiCR', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '2523cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '65 PS', torque_nm: '195 Nm' },
        { variant_name: 'Bolero Pik-Up ExtraStrong 1.3T Diesel', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '2523cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '75 PS', torque_nm: '200 Nm' },
        { variant_name: 'Bolero Pik-Up 4x4 2.5L m2DiCR Heavy Terrain', fuel_type: 'Diesel', transmission: 'Manual', drive_type: '4WD', seating_capacity: 2, engine_cc: '2523cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '75 PS', torque_nm: '200 Nm' },
        { variant_name: 'Bolero Pik-Up CNG ExtraStrong 1.2T', fuel_type: 'CNG', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '2523cc CNG', battery_capacity_kwh: 'N/A', power_ps: '67 PS', torque_nm: '178 Nm' },
      ];
    }

    if (mLower.includes('pro 2049') || mLower.includes('pro 3019') || mLower.includes('eicher')) {
      return [
        { variant_name: 'Pro 2049 CBC 2.0L Diesel 4.9T', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '2000cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '100 PS', torque_nm: '280 Nm' },
        { variant_name: 'Pro 2049 LCV City Freighter 4.9T', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '2000cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '100 PS', torque_nm: '280 Nm' },
        { variant_name: 'Pro 2049 High Deck Loading Truck', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '2000cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '100 PS', torque_nm: '280 Nm' },
        { variant_name: 'Pro 3019 18.5T CBC Diesel 6MT', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '3800cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '180 PS', torque_nm: '600 Nm' },
      ];
    }

    if (mLower.includes('traveller') || mLower.includes('urbania')) {
      return [
        { variant_name: 'Traveller 3350 13-Seater 2.6L FM2.6CR', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 13, engine_cc: '2596cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '350 Nm' },
        { variant_name: 'Traveller 4020 20-Seater Bus 2.6L', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 20, engine_cc: '2596cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '350 Nm' },
        { variant_name: 'Traveller Delivery Van High Roof 2.6L', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '2596cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '350 Nm' },
        { variant_name: 'Urbania Medium Wheelbase 13-Seater Executive', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 13, engine_cc: '2596cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '350 Nm' },
        { variant_name: 'Urbania Long Wheelbase 17-Seater Monocoque', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 17, engine_cc: '2596cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '350 Nm' },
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
    if (oemLower.includes('maruti')) {
      return [
        { model_name: 'Alto K10', category: 'Passenger Vehicle', body_type: 'Hatchback', variant_name: 'Alto K10 VXi Plus AGS 1.0L Petrol', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '998cc', battery_capacity_kwh: 'N/A', power_ps: '67 PS', torque_nm: '89 Nm' },
        { model_name: 'Alto 800', category: 'Passenger Vehicle', body_type: 'Hatchback', variant_name: 'Alto 800 LXi 0.8L Petrol 5MT', fuel_type: 'Petrol', transmission: 'Manual', drive_type: 'FWD', seating_capacity: 5, engine_cc: '796cc', battery_capacity_kwh: 'N/A', power_ps: '48 PS', torque_nm: '69 Nm' },
        { model_name: 'Brezza', category: 'Passenger Vehicle', body_type: 'SUV', variant_name: 'Brezza ZXi+ DualTone 1.5L Petrol 6AT', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1462cc', battery_capacity_kwh: 'N/A', power_ps: '103 PS', torque_nm: '137 Nm' },
        { model_name: 'Swift', category: 'Passenger Vehicle', body_type: 'Hatchback', variant_name: 'Swift ZXi+ 1.2 Z-Series AMT DualTone', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1197cc', battery_capacity_kwh: 'N/A', power_ps: '82 PS', torque_nm: '112 Nm' },
        { model_name: 'Baleno', category: 'Passenger Vehicle', body_type: 'Hatchback', variant_name: 'Baleno Alpha 1.2L AGS Automatic', fuel_type: 'Petrol', transmission: 'Automatic', drive_type: 'FWD', seating_capacity: 5, engine_cc: '1197cc', battery_capacity_kwh: 'N/A', power_ps: '90 PS', torque_nm: '113 Nm' },
      ];
    }
    if (oemLower.includes('ashok leyland')) {
      return [
        { model_name: 'Bada Dost', category: 'Commercial Vehicle', body_type: 'Pickup Truck', variant_name: 'Bada Dost i3 Plus 1.5L Diesel', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '1478cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '80 PS', torque_nm: '190 Nm' },
        { model_name: 'Dost+', category: 'Commercial Vehicle', body_type: 'Pickup Truck', variant_name: 'Dost+ LS 1.5L Diesel 2.8T', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '1478cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '70 PS', torque_nm: '170 Nm' },
      ];
    }
    if (oemLower.includes('eicher')) {
      return [
        { model_name: 'Pro 2049', category: 'Commercial Vehicle', body_type: 'Commercial Truck', variant_name: 'Pro 2049 CBC 2.0L Diesel 4.9T', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '2000cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '100 PS', torque_nm: '280 Nm' },
        { model_name: 'Pro 3019', category: 'Commercial Vehicle', body_type: 'Commercial Truck', variant_name: 'Pro 3019 18.5T CBC Diesel 6MT', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 3, engine_cc: '3800cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '180 PS', torque_nm: '600 Nm' },
      ];
    }
    if (oemLower.includes('force')) {
      return [
        { model_name: 'Traveller', category: 'Commercial Vehicle', body_type: 'Commercial Bus / Van', variant_name: 'Traveller 3350 13-Seater 2.6L FM2.6CR', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 13, engine_cc: '2596cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '350 Nm' },
        { model_name: 'Urbania', category: 'Commercial Vehicle', body_type: 'Commercial Bus / Van', variant_name: 'Urbania Medium Wheelbase 13-Seater Executive', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 13, engine_cc: '2596cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '115 PS', torque_nm: '350 Nm' },
      ];
    }
    if (oemLower.includes('isuzu')) {
      return [
        { model_name: 'D-Max', category: 'Commercial Vehicle', body_type: 'Pickup Truck', variant_name: 'D-Max Super Strong 1.7T Single Cab 2.5L Diesel', fuel_type: 'Diesel', transmission: 'Manual', drive_type: 'RWD', seating_capacity: 2, engine_cc: '2499cc Diesel', battery_capacity_kwh: 'N/A', power_ps: '78 PS', torque_nm: '176 Nm' },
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

