import { Router } from 'express';
import { getLedgerEntries, recordLedgerEntry, clearLedgerEntries } from '../controllers/ledger.controller';

const router = Router();

router.get('/', getLedgerEntries);
router.post('/', recordLedgerEntry);
router.post('/log-fetch', recordLedgerEntry);
router.delete('/clear', clearLedgerEntries);

export default router;
