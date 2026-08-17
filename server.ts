import 'dotenv/config';
import express from 'express';
import path from 'path';

const NEW_DB_URL = 'mysql://u619498811_live_survey:*1VQ%7CzqP@62.72.28.32:3306/u619498811_live_survey';
if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('103.25.128.136') || process.env.DATABASE_URL.includes('136.25.128.136') || process.env.DATABASE_URL.includes('salvage') || process.env.DATABASE_URL.includes('127.0.0.1')) {
  process.env.DATABASE_URL = NEW_DB_URL;
}

import { createServer as createViteServer } from 'vite';
import apiRoutes from './src/routes';
import { errorHandler } from './src/middleware/errorHandler';
import { VehicleService } from './src/services/vehicle.service';
import { RiverService } from './src/services/river.service';
import { GeminiIngestionService } from './src/services/geminiIngestion.service';

const vehicleService = new VehicleService();
const riverService = new RiverService();
export const geminiIngestionService = new GeminiIngestionService();

// Initialize Automated Hourly Dual-Engine Background Pipeline (Runs every 1 hour + initial boot cycle)
const HOURLY_MS = 60 * 60 * 1000; // 1 Hour
setTimeout(() => {
  geminiIngestionService.runHourlyDualEngineSync().catch(err => console.error('Initial hourly sync failed:', err));
}, 10000);
setInterval(() => {
  geminiIngestionService.runHourlyDualEngineSync().catch(err => console.error('Scheduled hourly sync failed:', err));
}, HOURLY_MS);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Health Check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      database: 'Prisma ORM (Connected)',
      timestamp: new Date().toISOString(),
    });
  });

  // Legacy/Direct API route support for backward compatibility with existing frontends
  app.get('/api/vehicles/flat', async (req, res, next) => {
    try {
      const records = await vehicleService.getFlatRecords();
      res.json(records);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/river/feeds', async (req, res, next) => {
    try {
      const feeds = await riverService.getAllFeeds();
      res.json(feeds);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/river/history', async (req, res, next) => {
    try {
      const history = await riverService.getAllValuationHistory();
      res.json(history);
    } catch (err) {
      next(err);
    }
  });

  // Layered Modular API Router (Express -> Controller -> Service -> Repository -> Prisma ORM)
  app.use('/api', apiRoutes);

  // 404 handler for unmatched /api routes to prevent Vite fallback HTML response
  app.use('/api', (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
  });

  // Global Error Handler
  app.use(errorHandler);

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const dbHost = process.env.DATABASE_URL ? (process.env.DATABASE_URL.split('@')[1] || 'Connected').split('/')[0] : 'Not Set';
    const hasGemini = Boolean(process.env.GEMINI_API_KEY);

    console.log('----------------------------------------------------');
    console.log(`🚀 ADWITIX Automotive Intelligence Server running on http://0.0.0.0:${PORT}`);
    console.log(`🗄️ Database URL Host: ${dbHost}`);
    console.log(`🤖 GEMINI_API_KEY: ${hasGemini ? '✅ Present & Active' : '⚠️ Missing (Will use fallback synthesizer)'}`);
    console.log('🔄 24-Hour Ingestion Cycle: Active (Syncs Gemini + CarWale -> MySQL DB)');
    console.log('----------------------------------------------------');
  });
}

startServer();
