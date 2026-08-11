import { Request, Response, NextFunction } from 'express';
import { ResearchService } from '../services/research.service';
import { GeminiIngestionService } from '../services/geminiIngestion.service';
import { indiaCatalogSyncService } from '../services/indiaCatalogSync.service';

const researchService = new ResearchService();
const geminiIngestionService = new GeminiIngestionService();

export async function conductResearch(req: Request, res: Response, next: NextFunction) {
  try {
    const { query, mode, category, market = 'Global' } = req.body;
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Research query is required.' });
    }

    const result = await researchService.conductResearch(query, mode, category, market);
    res.json({
      success: true,
      data: result.researchResult,
      db_record: result.savedRecord,
      source: 'MySQL Database (Persisted from Gemini)',
    });
  } catch (err: any) {
    if (err.message?.includes('GEMINI_API_KEY')) {
      return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is missing.' });
    }
    next(err);
  }
}

export async function runDailyScan(req: Request, res: Response, next: NextFunction) {
  try {
    const { scheduledTime = '06:00 AM IST', market = 'India', mode } = req.body || {};
    const syncMode = mode || process.env.DAILY_SYNC_MODE || 'india_full';

    // Default: full India catalog sync (all makes/models/variants + river rates)
    if (syncMode === 'india_full' || String(market).toLowerCase() === 'india') {
      const ingestionResult = await indiaCatalogSyncService.runFullIndiaSync();
      return res.json({
        success: true,
        scheduledTime,
        market: 'India',
        mode: 'india_full',
        source: 'MySQL Database',
        ingestionResult,
        report: {
          scannedOEMsCount: ingestionResult.oems_targeted,
          syncedOEMsCount: ingestionResult.oems_synced,
          status: 'Completed (India Catalog Synchronized with MySQL)',
          executedAt: new Date().toISOString(),
          logs: [
            'Initiated full India vehicle catalog sync (OEM → Model → Variant).',
            'Refreshed seed baseline and upserted live catalog records.',
            'Updated commodity river feeds for Concoction valuation.',
            `Database totals: ${ingestionResult.database_totals.manufacturers} OEMs, ${ingestionResult.database_totals.models} models, ${ingestionResult.database_totals.variants} variants.`,
          ],
        },
      });
    }

    // Legacy lightweight Gemini path (explicit opt-in)
    const ingestionResult = await geminiIngestionService.runDailySync(market);
    res.json({
      success: true,
      scheduledTime,
      market,
      mode: 'legacy_gemini',
      source: 'MySQL Database',
      ingestionResult,
      report: {
        scannedOEMsCount: 38,
        status: 'Completed (Synchronized with MySQL Database)',
        executedAt: new Date().toISOString(),
        logs: [
          'Initiated daily automated Gemini intelligence scan.',
          'Fetched updated vehicle specifications & commodity market rates.',
          'Persisted all records directly into MySQL database tables.',
          'Retrieved updated dataset from MySQL for Portal display.',
        ],
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function runIndiaCatalogSync(req: Request, res: Response, next: NextFunction) {
  try {
    const force = Boolean(req.body?.force);
    const ingestionResult = await indiaCatalogSyncService.runFullIndiaSync({ force });
    res.json({
      success: true,
      market: 'India',
      source: 'MySQL Database',
      ingestionResult,
    });
  } catch (err) {
    next(err);
  }
}
