import { Router } from 'express';
import { 
  getVehicles, 
  getManufacturers, 
  getModels, 
  createVehicle,
  getCanonicalIdentities,
  matchCanonicalIdentity,
  getAssemblyMaster,
  getVariantAssembly,
  getVehicleKnowledgeStatus
} from '../controllers/vehicle.controller';

const router = Router();

router.get('/flat', getVehicles);
router.get('/manufacturers', getManufacturers);
router.get('/models', getModels);
router.post('/create', createVehicle);

// Canonical Identity endpoints
router.get('/canonical', getCanonicalIdentities);
router.post('/canonical/match', matchCanonicalIdentity);

// Assembly Master endpoints
router.get('/assemblies', getAssemblyMaster);
router.get('/assemblies/variant/:variant_id', getVariantAssembly);

// Knowledge API status
router.get('/knowledge-status', getVehicleKnowledgeStatus);

export default router;
