import { Router } from 'express';
import {
  getV1Health,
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
  postV1Reconcile,
  getHourlySyncStatus,
  postTriggerHourlySync,
  postUniversalMassSweep,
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

const router = Router();

// Indian Automotive Data Hub API (Deadpool2000/Indian-Automotive-Data-Hub-API)
router.get('/indian-automotive-hub/search', searchIndianCars);
router.post('/indian-automotive-hub/ingest', ingestIndianCarVariant);

// CarWale Live Scraper & Ingestion API
router.get('/carwale/scrape', scrapeCarWaleNewCars);
router.post('/carwale/scrape', scrapeCarWaleNewCars);
router.post('/carwale/ingest', ingestCarWaleVariant);


// Health Heartbeat Endpoint
router.get('/health', getV1Health);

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
router.post('/records/reconcile', postV1Reconcile);
router.post('/reconcile', postV1Reconcile);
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

// Automated Hourly Dual-Engine & 48-Hour Trial Telemetry Routes
router.get('/sync/hourly-status', getHourlySyncStatus);
router.post('/sync/run-hourly', postTriggerHourlySync);
router.post('/sync/mass-normalize', postUniversalMassSweep);

export default router;
