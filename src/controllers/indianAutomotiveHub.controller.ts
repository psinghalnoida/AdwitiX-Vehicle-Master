import { Request, Response, NextFunction } from 'express';
import { IndianAutomotiveHubService } from '../services/indianAutomotiveHub.service';
import { VehicleService } from '../services/vehicle.service';
import { CarWaleScraperService } from '../services/carwaleScraper.service';

const hubService = new IndianAutomotiveHubService();
const vehicleService = new VehicleService();
const carwaleScraper = new CarWaleScraperService();

export async function searchIndianCars(req: Request, res: Response, next: NextFunction) {
  try {
    const { model_name, fuel_type, seats, vehicle_type } = req.query;
    
    const results = await hubService.searchCars({
      model_name: model_name as string,
      fuel_type: fuel_type as string,
      seats: seats as string,
      vehicle_type: vehicle_type as string,
    });

    res.json({
      success: true,
      api_source: 'Indian Automotive Data Hub API (GitHub: Deadpool2000/Indian-Automotive-Data-Hub-API)',
      count: results.length,
      data: results,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
}

export async function scrapeCarWaleNewCars(req: Request, res: Response, next: NextFunction) {
  try {
    const targetUrlOrQuery = (req.query.url as string) || (req.body?.url as string) || (req.query.query as string) || (req.body?.query as string);
    const data = await carwaleScraper.scrapeCarWale(targetUrlOrQuery);

    // AUTOMATIC DIRECT INGESTION TO MASTER DATABASE
    let autoIngestedCount = 0;
    if (data.models && Array.isArray(data.models)) {
      for (const model of data.models) {
        if (model.variants && Array.isArray(model.variants)) {
          for (const variant of model.variants) {
            try {
              const flatRecord = carwaleScraper.convertToFlatRecord(model, variant);
              await vehicleService.createVehicleFromRecord({
                category: flatRecord.Category,
                manufacturer: flatRecord.Manufacturer,
                model: flatRecord.Model,
                variant: flatRecord.Variant,
                body_type: flatRecord.Body_Type,
                fuel_type: flatRecord.Fuel_Type,
                engine_cc: flatRecord.Engine_CC,
                battery_capacity_kwh: flatRecord.Battery_Capacity_kWh,
                transmission: flatRecord.Transmission,
                drive_type: flatRecord.Drive_Type,
                seating_capacity: flatRecord.Seating,
                power_ps: String(flatRecord.Power_PS),
                torque_nm: String(flatRecord.Torque_Nm),
                official_model_url: flatRecord.Official_Model_URL,
                typical_scrap_weight_kg: Number(flatRecord.Typical_Scrap_Weight_kg || 1100),
                source: flatRecord.Source,
                source_confidence: 'OEM_OFFICIAL',
              });
              autoIngestedCount++;
            } catch (ingestErr) {
              console.warn('[CarWale Auto-Ingest] Duplicate or entry creation note:', ingestErr);
            }
          }
        }
      }
    }

    res.json({
      success: true,
      source: 'CarWale India (https://www.carwale.com/new-cars/)',
      source_url: data.source_url,
      total_models: data.total_models,
      auto_ingested_count: autoIngestedCount,
      notice: `${data.notice || ''} Automatically ingested ${autoIngestedCount} vehicle entries directly into the Master Database.`,
      data: data.models,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
}

export async function ingestCarWaleVariant(req: Request, res: Response, next: NextFunction) {
  try {
    const { model, variant } = req.body;
    if (!model || !variant) {
      return res.status(400).json({ error: 'Both model and variant objects are required.' });
    }

    const flatRecord = carwaleScraper.convertToFlatRecord(model, variant);
    const saved = await vehicleService.createVehicleFromRecord({
      category: flatRecord.Category,
      manufacturer: flatRecord.Manufacturer,
      model: flatRecord.Model,
      variant: flatRecord.Variant,
      body_type: flatRecord.Body_Type,
      fuel_type: flatRecord.Fuel_Type,
      engine_cc: flatRecord.Engine_CC,
      battery_capacity_kwh: flatRecord.Battery_Capacity_kWh,
      transmission: flatRecord.Transmission,
      drive_type: flatRecord.Drive_Type,
      seating_capacity: flatRecord.Seating,
      power_ps: String(flatRecord.Power_PS),
      torque_nm: String(flatRecord.Torque_Nm),
      official_model_url: flatRecord.Official_Model_URL,
      typical_scrap_weight_kg: Number(flatRecord.Typical_Scrap_Weight_kg || 1100),
      source: flatRecord.Source,
      source_confidence: 'OEM_OFFICIAL',
    });

    res.json({
      success: true,
      message: 'Successfully ingested variant scraped from CarWale into Master Database',
      record: saved,
    });
  } catch (err) {
    next(err);
  }
}

export async function ingestIndianCarVariant(req: Request, res: Response, next: NextFunction) {
  try {
    const { car, variant } = req.body;
    if (!car || !variant) {
      return res.status(400).json({ error: 'Both car and variant objects are required.' });
    }

    const flatRecord = hubService.convertToFlatRecord(car, variant);
    const saved = await vehicleService.createVehicleFromRecord({
      category: flatRecord.Category,
      manufacturer: flatRecord.Manufacturer,
      model: flatRecord.Model,
      variant: flatRecord.Variant,
      body_type: flatRecord.Body_Type,
      fuel_type: flatRecord.Fuel_Type,
      engine_cc: flatRecord.Engine_CC,
      battery_capacity_kwh: flatRecord.Battery_Capacity_kWh,
      transmission: flatRecord.Transmission,
      drive_type: flatRecord.Drive_Type,
      seating_capacity: flatRecord.Seating,
      power_ps: String(flatRecord.Power_PS),
      torque_nm: String(flatRecord.Torque_Nm),
      official_model_url: flatRecord.Official_Model_URL,
      typical_scrap_weight_kg: Number(flatRecord.Typical_Scrap_Weight_kg || 1000),
      source: flatRecord.Source,
      source_confidence: 'OEM_OFFICIAL',
    });

    res.json({
      success: true,
      message: 'Successfully ingested variant from Indian Automotive Data Hub API into Master Database',
      record: saved,
    });
  } catch (err) {
    next(err);
  }
}

