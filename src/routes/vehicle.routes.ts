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
  autoDiscoverModelVariants
} from '../controllers/vehicle.controller';

const router = Router();

router.get('/flat', getVehicles);
router.get('/manufacturers', getManufacturers);
router.get('/models', getModels);
router.post('/create', createVehicle);
router.post('/oem/auto-discover', autoDiscoverOem);
router.post('/model/auto-discover-variants', autoDiscoverModelVariants);
router.post('/discovery/oem', autoDiscoverOem);
router.post('/discovery/variants', autoDiscoverModelVariants);

// Canonical Identity endpoints
router.get('/canonical', getCanonicalIdentities);
router.post('/canonical/match', matchCanonicalIdentity);

// Assembly Master endpoints
router.get('/assemblies', getAssemblyMaster);
router.get('/assemblies/variant/:variant_id', getVariantAssembly);

// Knowledge API status
router.get('/knowledge-status', getVehicleKnowledgeStatus);

export default router;
