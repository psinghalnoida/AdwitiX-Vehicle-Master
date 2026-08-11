import prisma from '../lib/prisma';
import { 
  INITIAL_MANUFACTURERS, 
  INITIAL_MODELS, 
  INITIAL_VARIANTS, 
  INITIAL_SPECIFICATIONS 
} from '../data/vehicleData';

type MemoryManufacturer = {
  manufacturer_id: string;
  manufacturer_name: string;
  website: string;
  country: string;
  category: string;
  oem_status: string;
  created_at: Date;
  updated_at: Date;
  models?: MemoryModel[];
};

type MemoryModel = {
  model_id: string;
  manufacturer_id: string;
  model_name: string;
  category: string;
  body_type: string;
  launch_date: string | null;
  discontinued_date: string;
  official_model_url: string;
  created_at: Date;
  updated_at: Date;
};

type MemoryVariant = {
  variant_id: string;
  model_id: string;
  variant_name: string;
  fuel_type: string;
  transmission: string;
  drive_type: string;
  seating_capacity: number;
  engine_cc: string | null;
  battery_capacity_kwh: string | null;
  status: string;
  source: string | null;
  source_confidence: string;
  created_at: Date;
  updated_at: Date;
};

type MemorySpec = {
  spec_id: number;
  variant_id: string;
  power_ps: string | null;
  torque_nm: string | null;
  ground_clearance_mm: string | null;
  payload_capacity_kg: string | null;
  typical_scrap_weight_kg: number;
  major_assemblies: string | null;
  high_value_parts: string | null;
  known_salvage_demand: string;
  created_at: Date;
  updated_at: Date;
};

/** Process-local catalog used when MySQL/Prisma is unavailable so discovery still persists. */
const memoryCatalog = {
  manufacturers: new Map<string, MemoryManufacturer>(),
  models: new Map<string, MemoryModel>(),
  variants: new Map<string, MemoryVariant>(),
  specifications: new Map<string, MemorySpec>(),
  nextSpecId: 10_000,
};

export class VehicleRepository {
  private static seedingPromise: Promise<void> | null = null;

  async ensureSeeded() {
    if (VehicleRepository.seedingPromise) {
      return VehicleRepository.seedingPromise;
    }

    VehicleRepository.seedingPromise = this.doSeed();
    try {
      await VehicleRepository.seedingPromise;
    } finally {
      VehicleRepository.seedingPromise = null;
    }
  }

  private async doSeed() {
    try {
      const mfgCount = await prisma.vehicleManufacturer.count();
      const modelCount = await prisma.vehicleModel.count();
      const variantCount = await prisma.vehicleVariant.count();

      if (
        mfgCount >= INITIAL_MANUFACTURERS.length &&
        modelCount >= INITIAL_MODELS.length &&
        variantCount >= INITIAL_VARIANTS.length
      ) {
        return;
      }

      console.log(`Seeding database with initial OEMs, Models, and Variants (current DB OEMs: ${mfgCount}, Models: ${modelCount}, Variants: ${variantCount})...`);
      await this.upsertSeedCatalog();
      console.log('Database seeding complete.');
    } catch (err) {
      console.warn('Vehicle database seeding skipped (DB unreachable):', (err as Error).message);
      throw err;
    }
  }

  /** Force-refresh seeded India baseline rows so required MDM/salvage fields stay current. */
  async refreshSeedCatalog() {
    await this.upsertSeedCatalog();
  }

  private async upsertSeedCatalog() {
      for (const mfg of INITIAL_MANUFACTURERS) {
        await prisma.vehicleManufacturer.upsert({
          where: { manufacturer_id: mfg.Manufacturer_ID },
          update: {
            manufacturer_name: mfg.Manufacturer_Name,
            website: mfg.Website,
            country: mfg.Country,
            category: mfg.Category,
            oem_status: mfg.OEM_Status || 'Active Operational',
          },
          create: {
            manufacturer_id: mfg.Manufacturer_ID,
            manufacturer_name: mfg.Manufacturer_Name,
            website: mfg.Website,
            country: mfg.Country,
            category: mfg.Category,
            oem_status: mfg.OEM_Status || 'Active Operational',
          },
        });
      }

      for (const model of INITIAL_MODELS) {
        await prisma.vehicleModel.upsert({
          where: { model_id: model.Model_ID },
          update: {
            manufacturer_id: model.Manufacturer_ID,
            model_name: model.Model_Name,
            category: model.Category,
            body_type: model.Body_Type,
            launch_date: model.Launch_Date,
            discontinued_date: model.Discontinued_Date || 'N/A',
            official_model_url: model.Official_Model_URL,
          },
          create: {
            model_id: model.Model_ID,
            manufacturer_id: model.Manufacturer_ID,
            model_name: model.Model_Name,
            category: model.Category,
            body_type: model.Body_Type,
            launch_date: model.Launch_Date,
            discontinued_date: model.Discontinued_Date || 'N/A',
            official_model_url: model.Official_Model_URL,
          },
        });
      }

      for (const v of INITIAL_VARIANTS) {
        await prisma.vehicleVariant.upsert({
          where: { variant_id: v.Variant_ID },
          update: {
            model_id: v.Model_ID,
            variant_name: v.Variant_Name,
            fuel_type: v.Fuel,
            transmission: v.Transmission,
            drive_type: v.Drive || 'FWD',
            seating_capacity: v.Seats || 5,
            engine_cc: v.Engine || null,
            battery_capacity_kwh: v.Battery || null,
            status: v.Status || 'Current',
            source: v.Source || 'seed',
            source_confidence: 'SEED_DEMO_DATA',
          },
          create: {
            variant_id: v.Variant_ID,
            model_id: v.Model_ID,
            variant_name: v.Variant_Name,
            fuel_type: v.Fuel,
            transmission: v.Transmission,
            drive_type: v.Drive || 'FWD',
            seating_capacity: v.Seats || 5,
            engine_cc: v.Engine || null,
            battery_capacity_kwh: v.Battery || null,
            status: v.Status || 'Current',
            source: v.Source || 'seed',
            source_confidence: 'SEED_DEMO_DATA',
          },
        });
      }

      for (const spec of INITIAL_SPECIFICATIONS) {
        const scrapWeight = typeof spec.Typical_Scrap_Weight_kg === 'number' 
          ? spec.Typical_Scrap_Weight_kg 
          : parseInt(String(spec.Typical_Scrap_Weight_kg || '1000')) || 1000;

        await prisma.vehicleSpecification.upsert({
          where: { variant_id: spec.Variant_ID },
          update: {
            power_ps: spec.Power_PS ? String(spec.Power_PS) : null,
            torque_nm: spec.Torque_Nm ? String(spec.Torque_Nm) : null,
            ground_clearance_mm: spec.Ground_Clearance_mm ? String(spec.Ground_Clearance_mm) : null,
            payload_capacity_kg: spec.Payload_Capacity_kg ? String(spec.Payload_Capacity_kg) : null,
            typical_scrap_weight_kg: scrapWeight,
            major_assemblies: Array.isArray(spec.Major_Assemblies) ? spec.Major_Assemblies.join(', ') : spec.Major_Assemblies || null,
            high_value_parts: Array.isArray(spec.High_Value_Parts) ? spec.High_Value_Parts.join(', ') : spec.High_Value_Parts || null,
            known_salvage_demand: spec.Known_Salvage_Demand || 'Medium',
          },
          create: {
            variant_id: spec.Variant_ID,
            power_ps: spec.Power_PS ? String(spec.Power_PS) : null,
            torque_nm: spec.Torque_Nm ? String(spec.Torque_Nm) : null,
            ground_clearance_mm: spec.Ground_Clearance_mm ? String(spec.Ground_Clearance_mm) : null,
            payload_capacity_kg: spec.Payload_Capacity_kg ? String(spec.Payload_Capacity_kg) : null,
            typical_scrap_weight_kg: scrapWeight,
            major_assemblies: Array.isArray(spec.Major_Assemblies) ? spec.Major_Assemblies.join(', ') : spec.Major_Assemblies || null,
            high_value_parts: Array.isArray(spec.High_Value_Parts) ? spec.High_Value_Parts.join(', ') : spec.High_Value_Parts || null,
            known_salvage_demand: spec.Known_Salvage_Demand || 'Medium',
          },
        });
      }
  }

  async findManufacturerByName(name: string) {
    try {
      await this.ensureSeeded();
      const all = await prisma.vehicleManufacturer.findMany({
        include: { models: true },
      });
      const needle = name.toLowerCase().trim();
      return all.find(m => {
        const hay = m.manufacturer_name.toLowerCase();
        return hay === needle || hay.includes(needle) || needle.includes(hay);
      }) || null;
    } catch {
      return null;
    }
  }

  async findVariantByNaturalKey(params: {
    model_id: string;
    variant_name: string;
    fuel_type: string;
    transmission: string;
  }) {
    try {
      return await prisma.vehicleVariant.findFirst({
        where: {
          model_id: params.model_id,
          variant_name: params.variant_name,
          fuel_type: params.fuel_type,
          transmission: params.transmission,
        },
      });
    } catch {
      return null;
    }
  }

  async getAllManufacturers() {
    try {
      await this.ensureSeeded();
      return await prisma.vehicleManufacturer.findMany({
        include: {
          models: true,
        },
        orderBy: { manufacturer_name: 'asc' },
      });
    } catch (err) {
      console.warn('Database offline or unreachable, serving fallback manufacturers:', (err as Error).message);
      const seed: any[] = INITIAL_MANUFACTURERS.map(mfg => ({
        manufacturer_id: mfg.Manufacturer_ID,
        manufacturer_name: mfg.Manufacturer_Name,
        website: mfg.Website,
        country: mfg.Country,
        category: mfg.Category,
        oem_status: mfg.OEM_Status || 'Active Operational',
        created_at: new Date(),
        updated_at: new Date(),
        models: [
          ...INITIAL_MODELS.filter(mod => mod.Manufacturer_ID === mfg.Manufacturer_ID),
          ...Array.from(memoryCatalog.models.values()).filter(mod => mod.manufacturer_id === mfg.Manufacturer_ID),
        ].map(mod => ({
          model_id: (mod as any).Model_ID || (mod as any).model_id,
          manufacturer_id: (mod as any).Manufacturer_ID || (mod as any).manufacturer_id,
          model_name: (mod as any).Model_Name || (mod as any).model_name,
          category: (mod as any).Category || (mod as any).category,
          body_type: (mod as any).Body_Type || (mod as any).body_type,
          launch_date: (mod as any).Launch_Date || (mod as any).launch_date || null,
          discontinued_date: (mod as any).Discontinued_Date || (mod as any).discontinued_date || 'N/A',
          official_model_url: (mod as any).Official_Model_URL || (mod as any).official_model_url,
          created_at: new Date(),
          updated_at: new Date(),
        })),
      }));

      for (const mfg of memoryCatalog.manufacturers.values()) {
        if (!seed.some(s => s.manufacturer_id === mfg.manufacturer_id || s.manufacturer_name.toLowerCase() === mfg.manufacturer_name.toLowerCase())) {
          seed.push({
            ...mfg,
            models: Array.from(memoryCatalog.models.values())
              .filter(mod => mod.manufacturer_id === mfg.manufacturer_id)
              .map(mod => ({ ...mod })),
          });
        }
      }

      return seed;
    }
  }

  async getAllModels() {
    try {
      await this.ensureSeeded();
      return await prisma.vehicleModel.findMany({
        include: {
          manufacturer: true,
          variants: true,
        },
        orderBy: { model_name: 'asc' },
      });
    } catch (err) {
      console.warn('Database offline or unreachable, serving fallback models:', (err as Error).message);
      const seed: any[] = INITIAL_MODELS.map(model => {
        const mfg = INITIAL_MANUFACTURERS.find(m => m.Manufacturer_ID === model.Manufacturer_ID)
          || memoryCatalog.manufacturers.get(model.Manufacturer_ID);
        const vars = [
          ...INITIAL_VARIANTS.filter(v => v.Model_ID === model.Model_ID),
          ...Array.from(memoryCatalog.variants.values()).filter(v => v.model_id === model.Model_ID),
        ];
        return {
          model_id: model.Model_ID,
          manufacturer_id: model.Manufacturer_ID,
          model_name: model.Model_Name,
          category: model.Category,
          body_type: model.Body_Type,
          launch_date: model.Launch_Date,
          discontinued_date: model.Discontinued_Date || 'N/A',
          official_model_url: model.Official_Model_URL,
          created_at: new Date(),
          updated_at: new Date(),
          manufacturer: mfg ? {
            manufacturer_id: (mfg as any).Manufacturer_ID || (mfg as any).manufacturer_id,
            manufacturer_name: (mfg as any).Manufacturer_Name || (mfg as any).manufacturer_name,
            website: (mfg as any).Website || (mfg as any).website,
            country: (mfg as any).Country || (mfg as any).country,
            category: (mfg as any).Category || (mfg as any).category,
            oem_status: (mfg as any).OEM_Status || (mfg as any).oem_status || 'Active Operational',
            created_at: new Date(),
            updated_at: new Date(),
          } : null,
          variants: vars.map((v: any) => ({
            variant_id: v.Variant_ID || v.variant_id,
            model_id: v.Model_ID || v.model_id,
            variant_name: v.Variant_Name || v.variant_name,
            fuel_type: v.Fuel || v.fuel_type,
            transmission: v.Transmission || v.transmission,
            drive_type: v.Drive || v.drive_type || 'FWD',
            seating_capacity: v.Seats || v.seating_capacity || 5,
            engine_cc: v.Engine || v.engine_cc || null,
            battery_capacity_kwh: v.Battery || v.battery_capacity_kwh || null,
            status: v.Status || v.status || 'Current',
            source: v.Source || v.source || null,
            created_at: new Date(),
            updated_at: new Date(),
          })),
        };
      });

      for (const mem of memoryCatalog.models.values()) {
        if (seed.some(s => s.model_id === mem.model_id)) continue;
        const mfg = memoryCatalog.manufacturers.get(mem.manufacturer_id)
          || INITIAL_MANUFACTURERS.find(m => m.Manufacturer_ID === mem.manufacturer_id);
        seed.push({
          model_id: mem.model_id,
          manufacturer_id: mem.manufacturer_id,
          model_name: mem.model_name,
          category: mem.category as any,
          body_type: mem.body_type as any,
          launch_date: mem.launch_date as any,
          discontinued_date: mem.discontinued_date,
          official_model_url: mem.official_model_url,
          created_at: new Date(),
          updated_at: new Date(),
          manufacturer: mfg ? {
            manufacturer_id: (mfg as any).Manufacturer_ID || (mfg as any).manufacturer_id,
            manufacturer_name: (mfg as any).Manufacturer_Name || (mfg as any).manufacturer_name,
            website: (mfg as any).Website || (mfg as any).website,
            country: (mfg as any).Country || (mfg as any).country,
            category: ((mfg as any).Category || (mfg as any).category) as any,
            oem_status: (mfg as any).OEM_Status || (mfg as any).oem_status || 'Active Operational',
            created_at: new Date(),
            updated_at: new Date(),
          } : null,
          variants: Array.from(memoryCatalog.variants.values())
            .filter(v => v.model_id === mem.model_id)
            .map(v => ({
              variant_id: v.variant_id,
              model_id: v.model_id,
              variant_name: v.variant_name,
              fuel_type: v.fuel_type,
              transmission: v.transmission,
              drive_type: v.drive_type,
              seating_capacity: v.seating_capacity,
              engine_cc: v.engine_cc,
              battery_capacity_kwh: v.battery_capacity_kwh,
              status: v.status,
              source: v.source,
              created_at: new Date(),
              updated_at: new Date(),
            })),
        } as any);
      }

      return seed;
    }
  }

  async getAllVariants() {
    try {
      await this.ensureSeeded();
      return await prisma.vehicleVariant.findMany({
        include: {
          model: {
            include: {
              manufacturer: true,
            },
          },
          specifications: true,
        },
        orderBy: { variant_name: 'asc' },
      });
    } catch (err) {
      console.warn('Database offline or unreachable, serving fallback variants:', (err as Error).message);
      const seedRows = INITIAL_VARIANTS.map(v => {
        const model = INITIAL_MODELS.find(m => m.Model_ID === v.Model_ID);
        const mfg = model ? INITIAL_MANUFACTURERS.find(m => m.Manufacturer_ID === model.Manufacturer_ID) : null;
        const spec = INITIAL_SPECIFICATIONS.find(s => s.Variant_ID === v.Variant_ID)
          || memoryCatalog.specifications.get(v.Variant_ID);
        return this.buildFallbackVariantRow(v.Variant_ID, v.Model_ID, v.Variant_Name, v.Fuel, v.Transmission, v.Drive || 'FWD', v.Seats || 5, v.Engine || null, v.Battery || null, v.Status || 'Current', v.Source || null, (v as any).Source_Confidence || 'SEED_DEMO_DATA', model, mfg, spec);
      });

      for (const mem of memoryCatalog.variants.values()) {
        if (seedRows.some(r => r.variant_id === mem.variant_id)) continue;
        const model = memoryCatalog.models.get(mem.model_id)
          || INITIAL_MODELS.find(m => m.Model_ID === mem.model_id);
        const mfg = model
          ? (memoryCatalog.manufacturers.get((model as any).manufacturer_id || (model as any).Manufacturer_ID)
            || INITIAL_MANUFACTURERS.find(m => m.Manufacturer_ID === ((model as any).manufacturer_id || (model as any).Manufacturer_ID)))
          : null;
        const spec = memoryCatalog.specifications.get(mem.variant_id);
        seedRows.push(this.buildFallbackVariantRow(
          mem.variant_id,
          mem.model_id,
          mem.variant_name,
          mem.fuel_type,
          mem.transmission,
          mem.drive_type,
          mem.seating_capacity,
          mem.engine_cc,
          mem.battery_capacity_kwh,
          mem.status,
          mem.source,
          mem.source_confidence,
          model,
          mfg,
          spec,
        ));
      }

      return seedRows;
    }
  }

  private buildFallbackVariantRow(
    variantId: string,
    modelId: string,
    variantName: string,
    fuel: string,
    transmission: string,
    drive: string,
    seats: number,
    engine: string | null,
    battery: string | null,
    status: string,
    source: string | null,
    sourceConfidence: string,
    model: any,
    mfg: any,
    spec: any,
  ) {
    const modelName = model?.model_name || model?.Model_Name || 'Custom Model';
    const bodyType = model?.body_type || model?.Body_Type || 'SUV';
    const category = model?.category || model?.Category || 'Passenger Vehicle';
    const manufacturerId = model?.manufacturer_id || model?.Manufacturer_ID || mfg?.manufacturer_id || mfg?.Manufacturer_ID || 'MFG_CUST';
    const officialUrl = model?.official_model_url || model?.Official_Model_URL || '';
    const mfgName = mfg?.manufacturer_name || mfg?.Manufacturer_Name || 'Custom OEM';

    const scrapWeight = typeof spec?.Typical_Scrap_Weight_kg === 'number'
      ? spec.Typical_Scrap_Weight_kg
      : typeof spec?.typical_scrap_weight_kg === 'number'
        ? spec.typical_scrap_weight_kg
        : 1000;

    return {
      variant_id: variantId,
      model_id: modelId,
      variant_name: variantName,
      fuel_type: fuel,
      transmission,
      drive_type: drive,
      seating_capacity: seats,
      engine_cc: engine,
      battery_capacity_kwh: battery,
      status,
      source,
      source_confidence: sourceConfidence,
      created_at: new Date(),
      updated_at: new Date(),
      model: {
        model_id: modelId,
        manufacturer_id: manufacturerId,
        model_name: modelName,
        category,
        body_type: bodyType,
        launch_date: model?.launch_date || model?.Launch_Date || null,
        discontinued_date: model?.discontinued_date || model?.Discontinued_Date || 'N/A',
        official_model_url: officialUrl,
        created_at: new Date(),
        updated_at: new Date(),
        manufacturer: {
          manufacturer_id: manufacturerId,
          manufacturer_name: mfgName,
          website: mfg?.website || mfg?.Website || '',
          country: mfg?.country || mfg?.Country || 'India',
          category: mfg?.category || mfg?.Category || category,
          oem_status: mfg?.oem_status || mfg?.OEM_Status || 'Active Operational',
          created_at: new Date(),
          updated_at: new Date(),
        },
      },
      specifications: {
        spec_id: spec?.spec_id || 1,
        variant_id: variantId,
        power_ps: spec?.power_ps || (spec?.Power_PS != null ? String(spec.Power_PS) : null),
        torque_nm: spec?.torque_nm || (spec?.Torque_Nm != null ? String(spec.Torque_Nm) : null),
        ground_clearance_mm: spec?.ground_clearance_mm || (spec?.Ground_Clearance_mm != null ? String(spec.Ground_Clearance_mm) : null),
        payload_capacity_kg: spec?.payload_capacity_kg || (spec?.Payload_Capacity_kg != null ? String(spec.Payload_Capacity_kg) : null),
        typical_scrap_weight_kg: scrapWeight,
        major_assemblies: spec?.major_assemblies || (Array.isArray(spec?.Major_Assemblies) ? spec.Major_Assemblies.join(', ') : spec?.Major_Assemblies) || null,
        high_value_parts: spec?.high_value_parts || (Array.isArray(spec?.High_Value_Parts) ? spec.High_Value_Parts.join(', ') : spec?.High_Value_Parts) || null,
        known_salvage_demand: spec?.known_salvage_demand || spec?.Known_Salvage_Demand || 'Medium',
        created_at: new Date(),
        updated_at: new Date(),
      },
    };
  }

  async createManufacturer(data: {
    manufacturer_id: string;
    manufacturer_name: string;
    website: string;
    country?: string;
    category: string;
    oem_status?: string;
  }) {
    const memoryRow: MemoryManufacturer = {
      manufacturer_id: data.manufacturer_id,
      manufacturer_name: data.manufacturer_name,
      website: data.website,
      country: data.country || 'India',
      category: data.category,
      oem_status: data.oem_status || 'Active Operational',
      created_at: new Date(),
      updated_at: new Date(),
    };
    memoryCatalog.manufacturers.set(data.manufacturer_id, memoryRow);

    try {
      return await prisma.vehicleManufacturer.upsert({
        where: { manufacturer_id: data.manufacturer_id },
        update: {
          manufacturer_name: data.manufacturer_name,
          website: data.website,
          category: data.category,
          oem_status: data.oem_status || 'Active Operational',
        },
        create: {
          manufacturer_id: data.manufacturer_id,
          manufacturer_name: data.manufacturer_name,
          website: data.website,
          country: data.country || 'Global',
          category: data.category,
          oem_status: data.oem_status || 'Active Operational',
        },
      });
    } catch (err) {
      console.warn('DB createManufacturer fallback:', (err as Error).message);
      return memoryRow;
    }
  }

  async createModel(data: {
    model_id: string;
    manufacturer_id: string;
    model_name: string;
    category: string;
    body_type: string;
    launch_date?: string;
    discontinued_date?: string;
    official_model_url: string;
  }) {
    const memoryRow: MemoryModel = {
      model_id: data.model_id,
      manufacturer_id: data.manufacturer_id,
      model_name: data.model_name,
      category: data.category,
      body_type: data.body_type,
      launch_date: data.launch_date || null,
      discontinued_date: data.discontinued_date || 'N/A',
      official_model_url: data.official_model_url,
      created_at: new Date(),
      updated_at: new Date(),
    };
    memoryCatalog.models.set(data.model_id, memoryRow);

    try {
      return await prisma.vehicleModel.upsert({
        where: { model_id: data.model_id },
        update: {
          manufacturer_id: data.manufacturer_id,
          model_name: data.model_name,
          category: data.category,
          body_type: data.body_type,
          official_model_url: data.official_model_url,
        },
        create: {
          model_id: data.model_id,
          manufacturer_id: data.manufacturer_id,
          model_name: data.model_name,
          category: data.category,
          body_type: data.body_type,
          launch_date: data.launch_date || null,
          discontinued_date: data.discontinued_date || 'N/A',
          official_model_url: data.official_model_url,
        },
      });
    } catch (err) {
      console.warn('DB createModel fallback:', (err as Error).message);
      return memoryRow;
    }
  }

  async getAllSpecifications() {
    try {
      await this.ensureSeeded();
      return await prisma.vehicleSpecification.findMany({
        include: {
          variant: true,
        },
      });
    } catch (err) {
      console.warn('Database offline or unreachable, serving fallback specifications:', (err as Error).message);
      const rows = INITIAL_SPECIFICATIONS.map((spec, index) => {
        const v = INITIAL_VARIANTS.find(varItem => varItem.Variant_ID === spec.Variant_ID)
          || memoryCatalog.variants.get(spec.Variant_ID);
        return {
          spec_id: index + 1,
          variant_id: spec.Variant_ID,
          power_ps: spec.Power_PS ? String(spec.Power_PS) : null,
          torque_nm: spec.Torque_Nm ? String(spec.Torque_Nm) : null,
          ground_clearance_mm: spec.Ground_Clearance_mm ? String(spec.Ground_Clearance_mm) : null,
          payload_capacity_kg: spec.Payload_Capacity_kg ? String(spec.Payload_Capacity_kg) : null,
          typical_scrap_weight_kg: typeof spec.Typical_Scrap_Weight_kg === 'number' ? spec.Typical_Scrap_Weight_kg : 1000,
          major_assemblies: Array.isArray(spec.Major_Assemblies) ? spec.Major_Assemblies.join(', ') : spec.Major_Assemblies || null,
          high_value_parts: Array.isArray(spec.High_Value_Parts) ? spec.High_Value_Parts.join(', ') : spec.High_Value_Parts || null,
          known_salvage_demand: spec.Known_Salvage_Demand || 'Medium',
          created_at: new Date(),
          updated_at: new Date(),
          variant: v ? {
            variant_id: (v as any).Variant_ID || (v as any).variant_id,
            model_id: (v as any).Model_ID || (v as any).model_id,
            variant_name: (v as any).Variant_Name || (v as any).variant_name,
            fuel_type: (v as any).Fuel || (v as any).fuel_type,
            transmission: (v as any).Transmission || (v as any).transmission,
            drive_type: (v as any).Drive || (v as any).drive_type || 'FWD',
            seating_capacity: (v as any).Seats || (v as any).seating_capacity || 5,
            engine_cc: (v as any).Engine || (v as any).engine_cc || null,
            battery_capacity_kwh: (v as any).Battery || (v as any).battery_capacity_kwh || null,
            status: (v as any).Status || (v as any).status || 'Current',
            source: (v as any).Source || (v as any).source || null,
            created_at: new Date(),
            updated_at: new Date(),
          } : null,
        };
      });

      for (const mem of memoryCatalog.specifications.values()) {
        if (rows.some(r => r.variant_id === mem.variant_id)) continue;
        const v = memoryCatalog.variants.get(mem.variant_id);
        rows.push({
          ...mem,
          variant: v ? {
            variant_id: v.variant_id,
            model_id: v.model_id,
            variant_name: v.variant_name,
            fuel_type: v.fuel_type,
            transmission: v.transmission,
            drive_type: v.drive_type,
            seating_capacity: v.seating_capacity,
            engine_cc: v.engine_cc,
            battery_capacity_kwh: v.battery_capacity_kwh,
            status: v.status,
            source: v.source,
            created_at: new Date(),
            updated_at: new Date(),
          } : null,
        });
      }

      return rows;
    }
  }

  async createVariantWithSpec(data: {
    variant_id: string;
    model_id: string;
    variant_name: string;
    fuel_type: string;
    transmission: string;
    drive_type?: string;
    seating_capacity?: number;
    engine_cc?: string;
    battery_capacity_kwh?: string;
    status?: string;
    source?: string;
    source_confidence?: string;
    specifications?: {
      power_ps?: string;
      torque_nm?: string;
      ground_clearance_mm?: string;
      payload_capacity_kg?: string;
      typical_scrap_weight_kg?: number;
      major_assemblies?: string;
      high_value_parts?: string;
      known_salvage_demand?: string;
    };
  }) {
    const incomingConfidence = data.source_confidence || 'OEM_OFFICIAL';
    const memoryVariant: MemoryVariant = {
      variant_id: data.variant_id,
      model_id: data.model_id,
      variant_name: data.variant_name,
      fuel_type: data.fuel_type,
      transmission: data.transmission,
      drive_type: data.drive_type || 'FWD',
      seating_capacity: data.seating_capacity || 5,
      engine_cc: data.engine_cc || null,
      battery_capacity_kwh: data.battery_capacity_kwh || null,
      status: data.status || 'Current',
      source: data.source || null,
      source_confidence: incomingConfidence,
      created_at: new Date(),
      updated_at: new Date(),
    };
    memoryCatalog.variants.set(data.variant_id, memoryVariant);

    if (data.specifications) {
      memoryCatalog.specifications.set(data.variant_id, {
        spec_id: memoryCatalog.nextSpecId++,
        variant_id: data.variant_id,
        power_ps: data.specifications.power_ps || null,
        torque_nm: data.specifications.torque_nm || null,
        ground_clearance_mm: data.specifications.ground_clearance_mm || null,
        payload_capacity_kg: data.specifications.payload_capacity_kg || null,
        typical_scrap_weight_kg: data.specifications.typical_scrap_weight_kg || 1000,
        major_assemblies: data.specifications.major_assemblies || null,
        high_value_parts: data.specifications.high_value_parts || null,
        known_salvage_demand: data.specifications.known_salvage_demand || 'Medium',
        created_at: new Date(),
        updated_at: new Date(),
      });
    }

    try {
      const CONFIDENCE_RANK: Record<string, number> = {
        'OEM_OFFICIAL': 5,
        'CARWALE_DIRECT': 4,
        'CARWALE_AI_SEARCH_EXTRACTED': 3,
        'THIRD_PARTY_SCRAPER': 3,
        'SEED_DEMO_DATA': 2,
        'FALLBACK_DATA': 1,
        'UNVERIFIED_SOURCE': 1,
      };

      const incomingRank = CONFIDENCE_RANK[incomingConfidence] || 1;

      // Check for existing record reconciliation
      const existing = await prisma.vehicleVariant.findUnique({
        where: { variant_id: data.variant_id },
        include: { specifications: true },
      });

      if (existing) {
        const existingConfidence = existing.source_confidence || 'OEM_OFFICIAL';
        const existingRank = CONFIDENCE_RANK[existingConfidence] || 1;

        if (incomingRank < existingRank) {
          console.log(`🛡️ [Reconciliation Engine] Retained high-confidence '${existingConfidence}' record for ${data.variant_id}. Incoming lower-confidence '${incomingConfidence}' data demoted.`);
          
          await prisma.vehicleVariant.update({
            where: { variant_id: data.variant_id },
            data: {
              engine_cc: existing.engine_cc || data.engine_cc || null,
              battery_capacity_kwh: existing.battery_capacity_kwh || data.battery_capacity_kwh || null,
              source: existing.source || data.source || null,
            },
          });
        } else {
          if (incomingRank > existingRank) {
            console.log(`⚡ [Reconciliation Engine] Upgraded record ${data.variant_id} from '${existingConfidence}' to '${incomingConfidence}'.`);
          }

          await prisma.vehicleVariant.update({
            where: { variant_id: data.variant_id },
            data: {
              model_id: data.model_id,
              variant_name: data.variant_name,
              fuel_type: data.fuel_type,
              transmission: data.transmission,
              drive_type: data.drive_type || existing.drive_type,
              seating_capacity: data.seating_capacity || existing.seating_capacity,
              engine_cc: data.engine_cc || existing.engine_cc,
              battery_capacity_kwh: data.battery_capacity_kwh || existing.battery_capacity_kwh,
              status: data.status || existing.status,
              source: data.source || existing.source,
              source_confidence: incomingConfidence,
            },
          });

          if (data.specifications) {
            await prisma.vehicleSpecification.upsert({
              where: { variant_id: data.variant_id },
              update: {
                power_ps: data.specifications.power_ps || null,
                torque_nm: data.specifications.torque_nm || null,
                ground_clearance_mm: data.specifications.ground_clearance_mm || null,
                payload_capacity_kg: data.specifications.payload_capacity_kg || null,
                typical_scrap_weight_kg: data.specifications.typical_scrap_weight_kg || 1000,
                major_assemblies: data.specifications.major_assemblies || null,
                high_value_parts: data.specifications.high_value_parts || null,
                known_salvage_demand: data.specifications.known_salvage_demand || 'Medium',
              },
              create: {
                variant_id: data.variant_id,
                power_ps: data.specifications.power_ps || null,
                torque_nm: data.specifications.torque_nm || null,
                ground_clearance_mm: data.specifications.ground_clearance_mm || null,
                payload_capacity_kg: data.specifications.payload_capacity_kg || null,
                typical_scrap_weight_kg: data.specifications.typical_scrap_weight_kg || 1000,
                major_assemblies: data.specifications.major_assemblies || null,
                high_value_parts: data.specifications.high_value_parts || null,
                known_salvage_demand: data.specifications.known_salvage_demand || 'Medium',
              },
            });
          }
        }
      } else {
        await prisma.vehicleVariant.create({
          data: {
            variant_id: data.variant_id,
            model_id: data.model_id,
            variant_name: data.variant_name,
            fuel_type: data.fuel_type,
            transmission: data.transmission,
            drive_type: data.drive_type || 'FWD',
            seating_capacity: data.seating_capacity || 5,
            engine_cc: data.engine_cc || null,
            battery_capacity_kwh: data.battery_capacity_kwh || null,
            status: data.status || 'Current',
            source: data.source || null,
            source_confidence: incomingConfidence,
          },
        });

        if (data.specifications) {
          await prisma.vehicleSpecification.create({
            data: {
              variant_id: data.variant_id,
              power_ps: data.specifications.power_ps || null,
              torque_nm: data.specifications.torque_nm || null,
              ground_clearance_mm: data.specifications.ground_clearance_mm || null,
              payload_capacity_kg: data.specifications.payload_capacity_kg || null,
              typical_scrap_weight_kg: data.specifications.typical_scrap_weight_kg || 1000,
              major_assemblies: data.specifications.major_assemblies || null,
              high_value_parts: data.specifications.high_value_parts || null,
              known_salvage_demand: data.specifications.known_salvage_demand || 'Medium',
            },
          });
        }
      }

      return await prisma.vehicleVariant.findUnique({
        where: { variant_id: data.variant_id },
        include: {
          model: {
            include: {
              manufacturer: true,
            },
          },
          specifications: true,
        },
      });
    } catch (err) {
      console.warn('DB createVariantWithSpec fallback:', (err as Error).message);
      const memModel = memoryCatalog.models.get(data.model_id);
      const memMfg = memModel ? memoryCatalog.manufacturers.get(memModel.manufacturer_id) : undefined;
      const memSpec = memoryCatalog.specifications.get(data.variant_id);
      return {
        variant_id: data.variant_id,
        model_id: data.model_id,
        variant_name: data.variant_name,
        fuel_type: data.fuel_type,
        transmission: data.transmission,
        drive_type: data.drive_type || 'FWD',
        seating_capacity: data.seating_capacity || 5,
        engine_cc: data.engine_cc || null,
        battery_capacity_kwh: data.battery_capacity_kwh || null,
        status: data.status || 'Current',
        source: data.source || null,
        source_confidence: data.source_confidence || 'OEM_OFFICIAL',
        created_at: new Date(),
        updated_at: new Date(),
        model: {
          model_id: data.model_id,
          manufacturer_id: memModel?.manufacturer_id || memMfg?.manufacturer_id || 'MFG_CUST',
          model_name: memModel?.model_name || 'Custom Model',
          category: memModel?.category || 'Passenger Vehicle',
          body_type: memModel?.body_type || 'SUV',
          launch_date: memModel?.launch_date || null,
          discontinued_date: memModel?.discontinued_date || 'N/A',
          official_model_url: memModel?.official_model_url || '',
          created_at: new Date(),
          updated_at: new Date(),
          manufacturer: {
            manufacturer_id: memMfg?.manufacturer_id || memModel?.manufacturer_id || 'MFG_CUST',
            manufacturer_name: memMfg?.manufacturer_name || 'Custom OEM',
            website: memMfg?.website || '',
            country: memMfg?.country || 'India',
            category: memMfg?.category || 'Passenger Vehicle',
            oem_status: memMfg?.oem_status || 'Active Operational',
            created_at: new Date(),
            updated_at: new Date(),
          }
        },
        specifications: {
          spec_id: memSpec?.spec_id || 1,
          variant_id: data.variant_id,
          power_ps: data.specifications?.power_ps || memSpec?.power_ps || null,
          torque_nm: data.specifications?.torque_nm || memSpec?.torque_nm || null,
          ground_clearance_mm: data.specifications?.ground_clearance_mm || memSpec?.ground_clearance_mm || null,
          payload_capacity_kg: data.specifications?.payload_capacity_kg || memSpec?.payload_capacity_kg || null,
          typical_scrap_weight_kg: data.specifications?.typical_scrap_weight_kg || memSpec?.typical_scrap_weight_kg || 1000,
          major_assemblies: data.specifications?.major_assemblies || memSpec?.major_assemblies || null,
          high_value_parts: data.specifications?.high_value_parts || memSpec?.high_value_parts || null,
          known_salvage_demand: data.specifications?.known_salvage_demand || memSpec?.known_salvage_demand || 'Medium',
          created_at: new Date(),
          updated_at: new Date(),
        }
      };
    }
  }
}
