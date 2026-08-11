import { Router } from 'express';
import {
  deleteAllRecords,
  getV1Manufacturers,
  getV1Models,
  getV1Variants,
  getV1Specifications,
  postV1Records,
  postV1BulkImport,
  exportMasterData,
  exportRiverFeed,
  postRiverFeed,
  bulkUpdateRiverFeeds,
  exportValuationHistory,
  postValuationHistory,
  calculateConcoction,
  getSchemaDdl,
  getDiagnostics,
  deleteSingleRecord,
  updateSingleRecord,
} from '../controllers/v1.controller';
import { getLedgerEntries, recordLedgerEntry, clearLedgerEntries } from '../controllers/ledger.controller';

import {
  getCanonicalIdentities,
  matchCanonicalIdentity,
  getAssemblyMaster,
  getVariantAssembly,
  getVehicleKnowledgeStatus
} from '../controllers/vehicle.controller';

import {
  searchIndianCars,
  ingestIndianCarVariant,
  scrapeCarWaleNewCars,
  ingestCarWaleVariant,
} from '../controllers/indianAutomotiveHub.controller';
import { autoDiscoverOem, autoDiscoverModelVariants } from '../controllers/vehicle.controller';
import { runDailyScan, runIndiaCatalogSync } from '../controllers/research.controller';

const router = Router();

// Indian Automotive Data Hub API (Deadpool2000/Indian-Automotive-Data-Hub-API)
router.get('/indian-automotive-hub/search', searchIndianCars);
router.post('/indian-automotive-hub/ingest', ingestIndianCarVariant);

// CarWale Live Scraper & Ingestion API
router.get('/carwale/scrape', scrapeCarWaleNewCars);
router.post('/carwale/scrape', scrapeCarWaleNewCars);
router.post('/carwale/ingest', ingestCarWaleVariant);

// Dynamic OEM / model discovery aliases used by PublicValuationQuery
router.post('/oem/auto-discover', autoDiscoverOem);
router.post('/model/auto-discover-variants', autoDiscoverModelVariants);
router.post('/discovery/oem', autoDiscoverOem);
router.post('/discovery/variants', autoDiscoverModelVariants);

// India full catalog sync + daily scan aliases under /api/v1
router.post('/scheduler/daily-scan', runDailyScan);
router.post('/scheduler/india-catalog-sync', runIndiaCatalogSync);
router.get('/scheduler/india-catalog-sync', runIndiaCatalogSync);


// Canonical Vehicle Identity API Engine
router.get('/canonical-identity', getCanonicalIdentities);
router.post('/canonical-identity/match', matchCanonicalIdentity);

// Assembly Master & Evidence Backbone API Engine
router.get('/assemblies', getAssemblyMaster);
router.get('/assemblies/variant/:variant_id', getVariantAssembly);
router.get('/knowledge-status', getVehicleKnowledgeStatus);

router.get('/manufacturers', getV1Manufacturers);
router.delete('/records', deleteAllRecords);
router.delete('/records/:id', deleteSingleRecord);
router.put('/records/:id', updateSingleRecord);
router.delete('/clear-database', deleteAllRecords);
router.post('/clear-database', deleteAllRecords);
router.get('/models', getV1Models);
router.get('/variants', getV1Variants);
router.get('/specifications', getV1Specifications);
router.post('/records', postV1Records);
router.post('/import/bulk', postV1BulkImport);

// Ledger API Endpoints
router.get('/ledger', getLedgerEntries);
router.post('/ledger', recordLedgerEntry);
router.post('/ledger/log-fetch', recordLedgerEntry);
router.delete('/ledger/clear', clearLedgerEntries);

router.get('/export/master-data', exportMasterData);
router.get('/export/river-feed', exportRiverFeed);
router.post('/export/river-feed', postRiverFeed);
router.post('/export/river-feed/bulk', bulkUpdateRiverFeeds);
router.get('/export/valuation-history', exportValuationHistory);
router.post('/export/valuation-history', postValuationHistory);
router.post('/concoction/calculate', calculateConcoction);
router.get('/schema/ddl', getSchemaDdl);
router.get('/diagnostics', getDiagnostics);

export default router;
