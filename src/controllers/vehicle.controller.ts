import { Request, Response, NextFunction } from 'express';
import { VehicleService } from '../services/vehicle.service';

const vehicleService = new VehicleService();

export async function getVehicles(req: Request, res: Response, next: NextFunction) {
  try {
    const flatRecords = await vehicleService.getFlatRecords();
    res.json(flatRecords);
  } catch (err) {
    next(err);
  }
}

export async function getManufacturers(req: Request, res: Response, next: NextFunction) {
  try {
    const mfgs = await vehicleService.getAllManufacturers();
    res.json(mfgs);
  } catch (err) {
    next(err);
  }
}

export async function getModels(req: Request, res: Response, next: NextFunction) {
  try {
    const models = await vehicleService.getAllModels();
    res.json(models);
  } catch (err) {
    next(err);
  }
}

export async function createVehicle(req: Request, res: Response, next: NextFunction) {
  try {
    const newVehicle = await vehicleService.createVehicleFromRecord(req.body);
    res.status(201).json({
      message: 'Vehicle master record created successfully',
      data: newVehicle,
    });
  } catch (err) {
    next(err);
  }
}
