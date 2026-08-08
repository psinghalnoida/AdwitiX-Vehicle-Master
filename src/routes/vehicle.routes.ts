import { Router } from 'express';
import { 
  getVehicles, 
  getManufacturers, 
  getModels, 
  createVehicle 
} from '../controllers/vehicle.controller';

const router = Router();

router.get('/flat', getVehicles);
router.get('/manufacturers', getManufacturers);
router.get('/models', getModels);
router.post('/create', createVehicle);

export default router;
