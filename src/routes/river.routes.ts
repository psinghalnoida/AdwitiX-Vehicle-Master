import { Router } from 'express';
import { 
  getFeeds, 
  getRecipes, 
  getValuationHistory, 
  addFeed, 
  saveValuationSnapshot 
} from '../controllers/river.controller';

const router = Router();

router.get('/feeds', getFeeds);
router.get('/recipes', getRecipes);
router.get('/history', getValuationHistory);
router.post('/feeds', addFeed);
router.post('/snapshot', saveValuationSnapshot);

export default router;
