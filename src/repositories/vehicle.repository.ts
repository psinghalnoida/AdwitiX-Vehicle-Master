import prisma from '../lib/prisma';
import { 
  INITIAL_MANUFACTURERS, 
  INITIAL_MODELS, 
  INITIAL_VARIANTS, 
  INITIAL_SPECIFICATIONS 
} from '../data/vehicleData';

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
      return INITIAL_MANUFACTURERS.map(mfg => ({
        manufacturer_id: mfg.Manufacturer_ID,
        manufacturer_name: mfg.Manufacturer_Name,
        website: mfg.Website,
        country: mfg.Country,
        category: mfg.Category,
        oem_status: mfg.OEM_Status || 'Active Operational',
        created_at: new Date(),
        updated_at: new Date(),
        models: INITIAL_MODELS.filter(mod => mod.Manufacturer_ID === mfg.Manufacturer_ID).map(mod => ({
          model_id: mod.Model_ID,
          manufacturer_id: mod.Manufacturer_ID,
          model_name: mod.Model_Name,
          category: mod.Category,
          body_type: mod.Body_Type,
          launch_date: mod.Launch_Date,
          discontinued_date: mod.Discontinued_Date || 'N/A',
          official_model_url: mod.Official_Model_URL,
          created_at: new Date(),
          updated_at: new Date(),
        })),
      }));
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
      return INITIAL_MODELS.map(model => {
        const mfg = INITIAL_MANUFACTURERS.find(m => m.Manufacturer_ID === model.Manufacturer_ID);
        const vars = INITIAL_VARIANTS.filter(v => v.Model_ID === model.Model_ID);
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
            manufacturer_id: mfg.Manufacturer_ID,
            manufacturer_name: mfg.Manufacturer_Name,
            website: mfg.Website,
            country: mfg.Country,
            category: mfg.Category,
            oem_status: mfg.OEM_Status || 'Active Operational',
            created_at: new Date(),
            updated_at: new Date(),
          } : null,
          variants: vars.map(v => ({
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
            source: v.Source || null,
            created_at: new Date(),
            updated_at: new Date(),
          })),
        };
      });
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
      return INITIAL_VARIANTS.map(v => {
        const model = INITIAL_MODELS.find(m => m.Model_ID === v.Model_ID);
        const mfg = model ? INITIAL_MANUFACTURERS.find(m => m.Manufacturer_ID === model.Manufacturer_ID) : null;
        const spec = INITIAL_SPECIFICATIONS.find(s => s.Variant_ID === v.Variant_ID);
        return {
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
          source: v.Source || null,
          created_at: new Date(),
          updated_at: new Date(),
          model: model ? {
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
              manufacturer_id: mfg.Manufacturer_ID,
              manufacturer_name: mfg.Manufacturer_Name,
              website: mfg.Website,
              country: mfg.Country,
              category: mfg.Category,
              oem_status: mfg.OEM_Status || 'Active Operational',
              created_at: new Date(),
              updated_at: new Date(),
            } : null,
          } : null,
          specifications: spec ? {
            spec_id: 1,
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
          } : null,
        };
      });
    }
  }

  async createManufacturer(data: {
    manufacturer_id: string;
    manufacturer_name: string;
    website: string;
    country?: string;
    category: string;
    oem_status?: string;
  }) {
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
      return {
        manufacturer_id: data.manufacturer_id,
        manufacturer_name: data.manufacturer_name,
        website: data.website,
        country: data.country || 'Global',
        category: data.category,
        oem_status: data.oem_status || 'Active Operational',
        created_at: new Date(),
        updated_at: new Date(),
      };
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
      return {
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
      return INITIAL_SPECIFICATIONS.map((spec, index) => {
        const v = INITIAL_VARIANTS.find(varItem => varItem.Variant_ID === spec.Variant_ID);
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
            source: v.Source || null,
            created_at: new Date(),
            updated_at: new Date(),
          } : null,
        };
      });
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

      const incomingConfidence = data.source_confidence || 'OEM_OFFICIAL';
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
        created_at: new Date(),
        updated_at: new Date(),
        model: {
          model_id: data.model_id,
          manufacturer_id: 'MFG_CUST',
          model_name: 'Custom Model',
          category: 'Passenger Vehicle',
          body_type: 'SUV',
          launch_date: null,
          discontinued_date: 'N/A',
          official_model_url: '',
          created_at: new Date(),
          updated_at: new Date(),
          manufacturer: {
            manufacturer_id: 'MFG_CUST',
            manufacturer_name: 'Custom OEM',
            website: '',
            country: 'Global',
            category: 'Passenger Vehicle',
            oem_status: 'Active Operational',
            created_at: new Date(),
            updated_at: new Date(),
          }
        },
        specifications: {
          spec_id: 1,
          variant_id: data.variant_id,
          power_ps: data.specifications?.power_ps || null,
          torque_nm: data.specifications?.torque_nm || null,
          ground_clearance_mm: data.specifications?.ground_clearance_mm || null,
          payload_capacity_kg: data.specifications?.payload_capacity_kg || null,
          typical_scrap_weight_kg: data.specifications?.typical_scrap_weight_kg || 1000,
          major_assemblies: data.specifications?.major_assemblies || null,
          high_value_parts: data.specifications?.high_value_parts || null,
          known_salvage_demand: data.specifications?.known_salvage_demand || 'Medium',
          created_at: new Date(),
          updated_at: new Date(),
        }
      };
    }
  }
}
