import { Router } from 'express';
import { runDailyScan } from '../controllers/research.controller';

const router = Router();

router.post('/daily-scan', runDailyScan);

export default router;
