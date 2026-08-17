import prisma from '../lib/prisma';
import { FALLBACK_CARWALE_MODELS, CarWaleScraperService } from '../services/carwaleScraper.service';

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
      if (mfgCount > 0) return;

      console.log('⚡ [Vehicle Repository] Initializing Database with canonical CarWale, BikeWale & TrucksDekho primary master models...');

      const scraper = new CarWaleScraperService();

      for (const mItem of FALLBACK_CARWALE_MODELS) {
        const mfgId = `MFG_${mItem.oem.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`;
        const modelId = `MOD_${mItem.oem.slice(0, 3).toUpperCase()}_${mItem.model_name.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`;

        const is2W = mItem.body_type?.toLowerCase().includes('scooter') || mItem.body_type?.toLowerCase().includes('motorcycle');
        const isCV = mItem.body_type?.toLowerCase().includes('truck') || mItem.body_type?.toLowerCase().includes('lcv') || mItem.body_type?.toLowerCase().includes('bus') || mItem.oem.toLowerCase().includes('ashok') || mItem.oem.toLowerCase().includes('eicher');

        const category = is2W ? 'Two-Wheeler' : isCV ? 'Commercial Vehicle' : 'Passenger Vehicle';

        // 1. Upsert Manufacturer
        await prisma.vehicleManufacturer.upsert({
          where: { manufacturer_id: mfgId },
          update: {},
          create: {
            manufacturer_id: mfgId,
            manufacturer_name: mItem.oem,
            website: mItem.carwale_url,
            country: 'India',
            category,
            oem_status: 'Active Operational',
          },
        });

        // 2. Upsert Model
        const isObsolete = mItem.launch_year_status?.toLowerCase().includes('obsolete') || mItem.launch_year_status?.toLowerCase().includes('discontinued');

        await prisma.vehicleModel.upsert({
          where: { model_id: modelId },
          update: {},
          create: {
            model_id: modelId,
            manufacturer_id: mfgId,
            model_name: mItem.model_name,
            category,
            body_type: mItem.body_type,
            launch_date: isObsolete ? '2010-01-01' : '2024-01-01',
            discontinued_date: isObsolete ? '2023-12-31' : 'N/A',
            official_model_url: mItem.carwale_url,
          },
        });

        // 3. Upsert Variants & Specs
        for (const vItem of mItem.variants) {
          const flat = scraper.convertToFlatRecord(mItem, vItem);

          await prisma.vehicleVariant.upsert({
            where: { variant_id: flat.Variant_ID },
            update: {},
            create: {
              variant_id: flat.Variant_ID,
              model_id: modelId,
              variant_name: flat.Variant,
              fuel_type: flat.Fuel_Type,
              transmission: flat.Transmission,
              drive_type: flat.Drive_Type,
              seating_capacity: flat.Seating,
              engine_cc: flat.Engine_CC,
              battery_capacity_kwh: flat.Battery_Capacity_kWh,
              status: flat.Status,
              source: flat.Source,
            },
          });

          await prisma.vehicleSpecification.upsert({
            where: { variant_id: flat.Variant_ID },
            update: {},
            create: {
              variant_id: flat.Variant_ID,
              power_ps: String(flat.Power_PS || '100 PS'),
              torque_nm: String(flat.Torque_Nm || '150 Nm'),
              ground_clearance_mm: `${flat.Ground_Clearance_mm || '185'} mm`,
              payload_capacity_kg: isCV ? '2000 kg' : '500 kg',
              typical_scrap_weight_kg: Number(flat.Typical_Scrap_Weight_kg) || 1200,
              major_assemblies: 'Powertrain, Transmission, Chassis, Catalytic Unit',
              high_value_parts: 'Engine Block, Transmission Casing, ECU',
              known_salvage_demand: 'High',
            },
          });
        }
      }

      console.log('Database initialization complete with multi-portal primary master entries.');
    } catch (err) {
      console.warn('Vehicle database initialization notice:', (err as Error).message);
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
      console.warn('Database query failed for manufacturers:', (err as Error).message);
      return [];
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
      console.warn('Database query failed for models:', (err as Error).message);
      return [];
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
      console.warn('Database query failed for variants:', (err as Error).message);
      return [];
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
      console.warn('createManufacturer notice:', (err as Error).message);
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
      console.warn('createModel notice:', (err as Error).message);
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
      console.warn('Database query failed for specifications:', (err as Error).message);
      return [];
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
        'OEM_OFFICIAL': 3,
        'THIRD_PARTY_SCRAPER': 2,
        'UNVERIFIED_SOURCE': 1,
      };

      const incomingConfidence = data.source_confidence || 'OEM_OFFICIAL';
      const incomingRank = CONFIDENCE_RANK[incomingConfidence] || 1;

      const existing = await prisma.vehicleVariant.findUnique({
        where: { variant_id: data.variant_id },
        include: { specifications: true },
      });

      if (existing) {
        const existingConfidence = (existing as any).source_confidence || 'OEM_OFFICIAL';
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
      console.warn('DB createVariantWithSpec notice:', (err as Error).message);
      return null;
    }
  }

  async updateVariantFields(
    variantId: string,
    variantUpdates: Record<string, any>,
    specUpdates?: Record<string, any>
  ) {
    try {
      if (Object.keys(variantUpdates).length > 0) {
        await prisma.vehicleVariant.update({
          where: { variant_id: variantId },
          data: variantUpdates,
        });
      }

      if (specUpdates && Object.keys(specUpdates).length > 0) {
        await prisma.vehicleSpecification.upsert({
          where: { variant_id: variantId },
          update: specUpdates,
          create: {
            variant_id: variantId,
            power_ps: specUpdates.power_ps || null,
            torque_nm: specUpdates.torque_nm || null,
            ground_clearance_mm: specUpdates.ground_clearance_mm || null,
            payload_capacity_kg: specUpdates.payload_capacity_kg || null,
            typical_scrap_weight_kg: specUpdates.typical_scrap_weight_kg || 1000,
            major_assemblies: specUpdates.major_assemblies || null,
            high_value_parts: specUpdates.high_value_parts || null,
            known_salvage_demand: specUpdates.known_salvage_demand || 'Medium',
          },
        });
      }
      return true;
    } catch (err) {
      console.warn(`[VehicleRepository] updateVariantFields notice for ${variantId}:`, (err as Error).message);
      return false;
    }
  }
}
