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
  getVehicleKnowledgeStatus,
  autoDiscoverOem,
  autoDiscoverModelVariants,
  reconcileScrapedVehicles
} from '../controllers/vehicle.controller';

const router = Router();

router.get('/flat', getVehicles);
router.get('/manufacturers', getManufacturers);
router.get('/models', getModels);
router.post('/create', createVehicle);
router.post('/reconcile', reconcileScrapedVehicles);
router.post('/oem/auto-discover', autoDiscoverOem);

router.post('/model/auto-discover-variants', autoDiscoverModelVariants);

// Canonical Identity endpoints
router.get('/canonical', getCanonicalIdentities);
router.post('/canonical/match', matchCanonicalIdentity);

// Assembly Master endpoints
router.get('/assemblies', getAssemblyMaster);
router.get('/assemblies/variant/:variant_id', getVariantAssembly);

// Knowledge API status
router.get('/knowledge-status', getVehicleKnowledgeStatus);

export default router;
