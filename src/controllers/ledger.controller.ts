import { Request, Response, NextFunction } from 'express';
import { LedgerService } from '../services/ledger.service';

const ledgerService = new LedgerService();

export async function getLedgerEntries(req: Request, res: Response, next: NextFunction) {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
    const eventType = req.query.eventType as string | undefined;

    const entries = await ledgerService.getLedgerEntries(limit, eventType);
    res.json({
      success: true,
      count: entries.length,
      data: entries,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
}

export async function recordLedgerEntry(req: Request, res: Response, next: NextFunction) {
  try {
    const { event_type, source, action_title, details, updates_made, deletions_made, status, duration_ms } = req.body;
    
    if (!action_title || !event_type) {
      return res.status(400).json({ success: false, message: 'Missing required fields: action_title, event_type' });
    }

    const entry = await ledgerService.recordEntry({
      event_type,
      source: source || 'Client REST API',
      action_title,
      details,
      updates_made,
      deletions_made,
      status: status || 'SUCCESS',
      duration_ms: duration_ms || 0,
    });

    res.status(201).json({ success: true, message: 'Ledger entry recorded', data: entry });
  } catch (err) {
    next(err);
  }
}

export async function clearLedgerEntries(req: Request, res: Response, next: NextFunction) {
  try {
    await ledgerService.clearLedger();
    res.json({ success: true, message: 'Data audit ledger history cleared.' });
  } catch (err) {
    next(err);
  }
}
