import { Router } from 'express';
import { runDailyScan, runIndiaCatalogSync } from '../controllers/research.controller';

const router = Router();

router.post('/daily-scan', runDailyScan);
router.post('/india-catalog-sync', runIndiaCatalogSync);
router.get('/india-catalog-sync', runIndiaCatalogSync);

export default router;
