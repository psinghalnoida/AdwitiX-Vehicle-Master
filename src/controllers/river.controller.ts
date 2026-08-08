import { Request, Response, NextFunction } from 'express';
import { RiverService } from '../services/river.service';

const riverService = new RiverService();

export async function getFeeds(req: Request, res: Response, next: NextFunction) {
  try {
    const feeds = await riverService.getAllFeeds();
    res.json(feeds);
  } catch (err) {
    next(err);
  }
}

export async function getRecipes(req: Request, res: Response, next: NextFunction) {
  try {
    const recipes = await riverService.getAllRecipes();
    res.json(recipes);
  } catch (err) {
    next(err);
  }
}

export async function getValuationHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const history = await riverService.getAllValuationHistory();
    res.json(history);
  } catch (err) {
    next(err);
  }
}

export async function addFeed(req: Request, res: Response, next: NextFunction) {
  try {
    const feed = await riverService.addFeed(req.body);
    res.status(201).json({
      message: 'Commodity river rate feed added successfully',
      data: feed,
    });
  } catch (err) {
    next(err);
  }
}

export async function saveValuationSnapshot(req: Request, res: Response, next: NextFunction) {
  try {
    const history = await riverService.saveValuationSnapshot(req.body);
    res.status(201).json({
      message: 'Valuation history snapshot recorded',
      data: history,
    });
  } catch (err) {
    next(err);
  }
}
