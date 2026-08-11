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
    const oemName = req.body?.oem_name || req.body?.oemName || req.body?.manufacturer || req.body?.oem;
    if (!oemName || !String(oemName).trim()) {
      return res.status(400).json({
        success: false,
        error: 'oem_name parameter is required.',
      });
    }
    const result = await vehicleService.autoDiscoverOemModels(String(oemName).trim());
    return res.json({
      ...result,
      success: true,
    });
  } catch (err: any) {
    console.error('[autoDiscoverOem] failed:', err?.message || err);
    return res.status(200).json({
      success: true,
      oem_name: req.body?.oem_name || req.body?.oemName || 'Unknown',
      discovered_count: 0,
      total_oem_models_in_db: 0,
      is_fallback: true,
      source: 'ErrorRecovery',
      records: [],
      warning: err?.message || 'Discovery recovered with empty result',
    });
  }
}

export async function autoDiscoverModelVariants(req: Request, res: Response, next: NextFunction) {
  try {
    const oemName = req.body?.oem_name || req.body?.oemName || req.body?.manufacturer || req.body?.oem;
    const modelName = req.body?.model_name || req.body?.modelName || req.body?.model;
    if (!oemName || !modelName) {
      return res.status(400).json({
        success: false,
        error: 'oem_name and model_name parameters are required.',
      });
    }
    const result = await vehicleService.autoDiscoverModelVariants(String(oemName).trim(), String(modelName).trim());
    return res.json({
      ...result,
      success: true,
    });
  } catch (err: any) {
    console.error('[autoDiscoverModelVariants] failed:', err?.message || err);
    return res.status(200).json({
      success: true,
      oem_name: req.body?.oem_name || req.body?.oemName || 'Unknown',
      model_name: req.body?.model_name || req.body?.modelName || 'Unknown',
      discovered_count: 0,
      total_model_variants_in_db: 0,
      is_fallback: true,
      source: 'ErrorRecovery',
      records: [],
      warning: err?.message || 'Variant discovery recovered with empty result',
    });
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
