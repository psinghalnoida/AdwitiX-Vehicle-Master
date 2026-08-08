import { Router } from 'express';
import { conductResearch } from '../controllers/research.controller';

const router = Router();

router.post('/', conductResearch);

export default router;
