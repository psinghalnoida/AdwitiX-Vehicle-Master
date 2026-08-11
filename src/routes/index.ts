import { Router } from 'express';
import v1Routes from './v1.routes';
import vehicleRoutes from './vehicle.routes';
import riverRoutes from './river.routes';
import researchRoutes from './research.routes';
import schedulerRoutes from './scheduler.routes';
import ledgerRoutes from './ledger.routes';

const router = Router();

router.use('/v1', v1Routes);
router.use('/vehicles', vehicleRoutes);
router.use('/river', riverRoutes);
router.use('/research', researchRoutes);
router.use('/scheduler', schedulerRoutes);
router.use('/ledger', ledgerRoutes);

export default router;
