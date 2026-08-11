import 'dotenv/config';
import express from 'express';
import path from 'path';

import { createServer as createViteServer } from 'vite';
import apiRoutes from './src/routes';
import { errorHandler } from './src/middleware/errorHandler';
import { VehicleService } from './src/services/vehicle.service';
import { RiverService } from './src/services/river.service';
import { indiaCatalogSyncService } from './src/services/indiaCatalogSync.service';
import {
  autoDiscoverOem,
  autoDiscoverModelVariants,
} from './src/controllers/vehicle.controller';

const vehicleService = new VehicleService();
const riverService = new RiverService();

// India full-catalog sync: boot + periodic refresh of all makes/models/variants + river rates
const SYNC_INTERVAL_MS = Number(process.env.INDIA_CATALOG_SYNC_INTERVAL_MS || 24 * 60 * 60 * 1000);
const SYNC_BOOT_DELAY_MS = Number(process.env.INDIA_CATALOG_SYNC_BOOT_DELAY_MS || 15000);
const SYNC_ON_BOOT = process.env.INDIA_CATALOG_SYNC_ON_BOOT !== '0';

if (SYNC_ON_BOOT) {
  setTimeout(() => {
    indiaCatalogSyncService
      .runFullIndiaSync()
      .catch(err => console.error('Initial India catalog sync failed:', err));
  }, SYNC_BOOT_DELAY_MS);
}

setInterval(() => {
  indiaCatalogSyncService
    .runFullIndiaSync()
    .catch(err => console.error('Scheduled India catalog sync failed:', err));
}, Math.max(SYNC_INTERVAL_MS, 60_000));

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '10mb' }));

  // API Health Check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      database: process.env.DATABASE_URL ? 'Prisma ORM (Configured)' : 'Not configured',
      indiaCatalogSync: {
        onBoot: SYNC_ON_BOOT,
        intervalMs: SYNC_INTERVAL_MS,
        bootDelayMs: SYNC_BOOT_DELAY_MS,
      },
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

  // Explicit discovery mounts — PublicValuationQuery historically called /api/v1/...
  // while modular routes first lived under /api/vehicles/... Keep both (+ short aliases)
  // registered on the app itself so HTML/static 404s cannot mask these endpoints.
  app.post('/api/v1/oem/auto-discover', autoDiscoverOem);
  app.post('/api/v1/model/auto-discover-variants', autoDiscoverModelVariants);
  app.post('/api/vehicles/oem/auto-discover', autoDiscoverOem);
  app.post('/api/vehicles/model/auto-discover-variants', autoDiscoverModelVariants);
  app.post('/api/discovery/oem', autoDiscoverOem);
  app.post('/api/discovery/variants', autoDiscoverModelVariants);

  // Layered Modular API Router (Express -> Controller -> Service -> Repository -> Prisma ORM)
  app.use('/api', apiRoutes);

  // 404 handler for unmatched /api routes to prevent Vite fallback HTML response
  app.use('/api', (req, res) => {
    res.status(404).json({
      success: false,
      error: `API route not found: ${req.method} ${req.originalUrl}`,
    });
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

  const server = app.listen(PORT, '0.0.0.0', () => {
    const dbHost = process.env.DATABASE_URL ? (process.env.DATABASE_URL.split('@')[1] || 'Connected').split('/')[0] : 'Not Set';
    const hasGemini = Boolean(process.env.GEMINI_API_KEY);

    console.log('----------------------------------------------------');
    console.log(`🚀 ADWITIX Automotive Intelligence Server running on http://0.0.0.0:${PORT}`);
    console.log(`🗄️ Database URL Host: ${dbHost}`);
    console.log(`🤖 GEMINI_API_KEY: ${hasGemini ? '✅ Present & Active' : '⚠️ Missing (Will use India seed + synthesizer)'}`);
    console.log(`🇮🇳 India Catalog Sync: ${SYNC_ON_BOOT ? 'Boot +' : ''} every ${Math.round(SYNC_INTERVAL_MS / 3600000)}h (OEM → Model → Variant + River)`);
    console.log('----------------------------------------------------');
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

startServer().catch((error) => {
  console.error('Server startup failed:', error);
  process.exit(1);
});
