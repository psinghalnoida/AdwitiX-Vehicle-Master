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

export async function getCanonicalIdentities(req: Request, res: Response, next: NextFunction) {
  try {
    const list = await vehicleService.getCanonicalIdentities();
    res.json(list);
  } catch (err) {
    next(err);
  }
}

export async function matchCanonicalIdentity(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.body?.query || req.query?.q || '';
    const result = await vehicleService.matchCanonicalIdentity(String(query));
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getAssemblyMaster(req: Request, res: Response, next: NextFunction) {
  try {
    const assemblies = await vehicleService.getAssemblyMaster();
    res.json(assemblies);
  } catch (err) {
    next(err);
  }
}

export async function getVariantAssembly(req: Request, res: Response, next: NextFunction) {
  try {
    const { variant_id } = req.params;
    const result = await vehicleService.getVariantAssemblyBreakdown(variant_id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function autoDiscoverOem(req: Request, res: Response, next: NextFunction) {
  try {
    const { oem_name } = req.body;
    if (!oem_name) {
      return res.status(400).json({ error: 'oem_name parameter is required.' });
    }
    const result = await vehicleService.autoDiscoverOemModels(String(oem_name));
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function autoDiscoverModelVariants(req: Request, res: Response, next: NextFunction) {
  try {
    const { oem_name, model_name } = req.body;
    if (!oem_name || !model_name) {
      return res.status(400).json({ error: 'oem_name and model_name parameters are required.' });
    }
    const result = await vehicleService.autoDiscoverModelVariants(String(oem_name), String(model_name));
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getVehicleKnowledgeStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const flat = await vehicleService.getFlatRecords();
    const assemblies = await vehicleService.getAssemblyMaster();
    res.json({
      service_name: 'ADWITIX Vehicle Master Knowledge Engine',
      role: 'Trusted Source of Vehicle Knowledge',
      status: 'OPERATIONAL',
      version: 'v1.4.0',
      total_canonical_identities: flat.length,
      total_assembly_categories: assemblies.length,
      consumers: [
        { name: 'RecoV Evidence Engine', access_level: 'READ_ONLY_KNOWLEDGE_API', status: 'ACTIVE' },
        { name: 'Market Analytics & River Consumer', access_level: 'DECOUPLED_STREAM_API', status: 'ACTIVE' },
        { name: 'Insurance Claims Engine', access_level: 'CANONICAL_IDENTITY_RESOLVER', status: 'ACTIVE' },
      ],
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
}

export async function reconcileScrapedVehicles(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = req.body.records || req.body.data || req.body;
    if (!payload || (Array.isArray(payload) && payload.length === 0)) {
      return res.status(400).json({ error: 'Please provide scraped vehicle records to reconcile in request body.' });
    }
    const result = await vehicleService.reconcileAndMergeScrapedData(payload);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

