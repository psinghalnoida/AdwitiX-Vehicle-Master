import React, { useState, useEffect } from 'react';
import {
  Activity,
  Clock,
  RefreshCw,
  Search,
  Filter,
  Trash2,
  Download,
  PlusCircle,
  Edit3,
  Database,
  CheckCircle2,
  XCircle,
  Sparkles,
  Zap,
  ShieldCheck,
  Calendar,
  Layers,
  Info,
  Server
} from 'lucide-react';
import { DataLedgerEntry, LedgerEventType } from '../types';

interface DataLedgerViewerProps {
  isFetchingData: boolean;
  lastFetchTime: Date | null;
  onTriggerFetch: () => Promise<void>;
  isAdminAuthenticated: boolean;
  onOpenAdminAuthModal: () => void;
}

export const DataLedgerViewer: React.FC<DataLedgerViewerProps> = ({
  isFetchingData,
  lastFetchTime,
  onTriggerFetch,
  isAdminAuthenticated,
  onOpenAdminAuthModal,
}) => {
  const [ledgerEntries, setLedgerEntries] = useState<DataLedgerEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedEntry, setSelectedEntry] = useState<DataLedgerEntry | null>(null);
  const [manualSyncMsg, setManualSyncMsg] = useState<string | null>(null);

  const fetchLedger = async () => {
    setIsLoading(true);
    try {
      const url = filterType !== 'ALL' ? `/api/v1/ledger?eventType=${filterType}` : '/api/v1/ledger';
      const r = await fetch(url);
      if (r.ok) {
        const json = await r.json();
        if (json.data) {
          setLedgerEntries(json.data);
        }
      }
    } catch (err) {
      console.warn('Failed to load ledger from backend:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
    const interval = setInterval(fetchLedger, 10000);
    return () => clearInterval(interval);
  }, [filterType]);

  const handleManualSync = async () => {
    setManualSyncMsg('Triggering Live MySQL Data Fetch...');
    const start = Date.now();
    await onTriggerFetch();
    
    // Log fetch explicitly to API
    try {
      await fetch('/api/v1/ledger/log-fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_type: 'DATA_FETCH',
          source: 'User Manual Sync Button',
          action_title: 'Manual Data Fetch & Refresh',
          details: 'User initiated full REST API fetch from MySQL database.',
          updates_made: 'Refreshed active React memory cache',
          deletions_made: 'None',
          status: 'SUCCESS',
          duration_ms: Date.now() - start,
        }),
      });
    } catch (e) {
      console.error('Failed to log fetch to ledger:', e);
    }

    setManualSyncMsg('Data Fetch Complete! Ledger Updated.');
    setTimeout(() => setManualSyncMsg(null), 3000);
    fetchLedger();
  };

  const handleClearLedger = async () => {
    if (!isAdminAuthenticated) {
      onOpenAdminAuthModal();
      return;
    }

    if (!confirm('Are you sure you want to clear all Data Audit Ledger entries?')) return;

    try {
      await fetch('/api/v1/ledger/clear', { method: 'DELETE' });
      setLedgerEntries([]);
      fetchLedger();
    } catch (err) {
      console.error('Failed to clear ledger:', err);
    }
  };

  const handleExportCsv = () => {
    if (ledgerEntries.length === 0) return;
    const headers = ['Ledger ID', 'Timestamp (UTC/ISO)', 'Event Type', 'Source', 'Action Title', 'Details', 'Updates Made', 'Deletions Made', 'Status', 'Duration (ms)'];
    const rows = ledgerEntries.map(e => [
      `"${e.ledger_id}"`,
      `"${e.timestamp}"`,
      `"${e.event_type}"`,
      `"${e.source}"`,
      `"${e.action_title.replace(/"/g, '""')}"`,
      `"${(e.details || '').replace(/"/g, '""')}"`,
      `"${(e.updates_made || '').replace(/"/g, '""')}"`,
      `"${(e.deletions_made || '').replace(/"/g, '""')}"`,
      `"${e.status}"`,
      e.duration_ms || 0
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `adwitix_data_audit_ledger_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredEntries = ledgerEntries.filter(entry => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      entry.action_title.toLowerCase().includes(q) ||
      entry.source.toLowerCase().includes(q) ||
      (entry.details && entry.details.toLowerCase().includes(q)) ||
      (entry.updates_made && entry.updates_made.toLowerCase().includes(q)) ||
      (entry.deletions_made && entry.deletions_made.toLowerCase().includes(q))
    );
  });

  // Calculate metrics
  const totalFetches = ledgerEntries.filter(e => e.event_type === 'DATA_FETCH').length;
  const totalCreations = ledgerEntries.filter(e => e.event_type === 'CREATION').length;
  const totalUpdates = ledgerEntries.filter(e => e.event_type === 'UPDATE').length;
  const totalDeletions = ledgerEntries.filter(e => e.event_type === 'DELETION').length;
  const totalGeminiSyncs = ledgerEntries.filter(e => e.event_type === 'GEMINI_SYNC').length;

  const getEventBadgeClass = (type: LedgerEventType) => {
    switch (type) {
      case 'DATA_FETCH':
        return 'bg-blue-950/80 border-blue-500/40 text-blue-300';
      case 'CREATION':
        return 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300';
      case 'UPDATE':
        return 'bg-amber-950/80 border-amber-500/40 text-amber-300';
      case 'DELETION':
        return 'bg-rose-950/80 border-rose-500/40 text-rose-300';
      case 'GEMINI_SYNC':
        return 'bg-purple-950/80 border-purple-500/40 text-purple-300';
      default:
        return 'bg-slate-800 border-slate-700 text-slate-300';
    }
  };

  const getEventIcon = (type: LedgerEventType) => {
    switch (type) {
      case 'DATA_FETCH':
        return <RefreshCw className="w-3.5 h-3.5 text-blue-400" />;
      case 'CREATION':
        return <PlusCircle className="w-3.5 h-3.5 text-emerald-400" />;
      case 'UPDATE':
        return <Edit3 className="w-3.5 h-3.5 text-amber-400" />;
      case 'DELETION':
        return <Trash2 className="w-3.5 h-3.5 text-rose-400" />;
      case 'GEMINI_SYNC':
        return <Sparkles className="w-3.5 h-3.5 text-purple-400" />;
      default:
        return <Activity className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner: Fetching Indicator & Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-blue-600/20 border border-blue-500/30 rounded-xl">
                <Activity className="w-5 h-5 text-blue-400 animate-pulse" />
              </div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Data Fetch Status & Audit Activity Ledger
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Real-time audit log tracking every MySQL data fetch, vehicle record creation, attribute update, record deletion, and AI Gemini ingestion event.
            </p>
          </div>

          {/* Live Fetching State & Trigger Button */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
            
            {/* Live Indicator Badge */}
            <div className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
              isFetchingData
                ? 'bg-blue-950/90 border-blue-500/60 text-blue-300 ring-2 ring-blue-500/30'
                : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
            }`}>
              {isFetchingData ? (
                <>
                  <RefreshCw className="w-4 h-4 text-blue-400 animate-spin" />
                  <span>Fetching Live MySQL Data...</span>
                </>
              ) : (
                <>
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <span>Data Synced • Active Connection</span>
                </>
              )}
            </div>

            {/* Manual Fetch Button - Only visible to Admin after unlocking */}
            {isAdminAuthenticated ? (
              <button
                onClick={handleManualSync}
                disabled={isFetchingData}
                className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white text-xs px-4 py-2.5 rounded-xl font-bold transition shadow-lg shadow-blue-600/20 border border-blue-400/30 shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetchingData ? 'animate-spin' : ''}`} />
                <span>Fetch Now</span>
              </button>
            ) : (
              <button
                onClick={onOpenAdminAuthModal}
                className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs px-3.5 py-2.5 rounded-xl font-bold transition border border-amber-500/30 shrink-0"
                title="Unlock Admin Portal to enable Manual Data Fetch"
              >
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Unlock to Fetch Data</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Message */}
        {manualSyncMsg && (
          <div className="mt-3 p-2 bg-blue-950/80 border border-blue-500/40 rounded-xl text-xs text-blue-200 flex items-center gap-2 animate-fadeIn">
            <Zap className="w-4 h-4 text-blue-400 animate-bounce" />
            <span>{manualSyncMsg}</span>
          </div>
        )}

        {/* Timestamp Stats Bar */}
        <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
          <div className="flex items-center space-x-2">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Last Successful Fetch:</span>
            <span className="font-mono text-slate-200 font-bold">
              {lastFetchTime ? lastFetchTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Just now'}
            </span>
          </div>

          <div className="flex items-center space-x-3 text-[11px] font-mono">
            <span className="text-slate-400">Database Engine:</span>
            <span className="text-emerald-400 font-semibold bg-slate-800 px-2 py-0.5 rounded">MySQL 8.0</span>
            <span className="text-slate-400">Host:</span>
            <span className="text-blue-300 bg-slate-800 px-2 py-0.5 rounded">62.72.28.32:3306</span>
          </div>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Data Fetches</span>
            <RefreshCw className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">{totalFetches}</p>
          <p className="text-[10px] text-blue-400 font-medium">REST API Sync Operations</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Record Creations</span>
            <PlusCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 font-mono">{totalCreations}</p>
          <p className="text-[10px] text-emerald-400/80 font-medium">New Vehicles / Imports</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Updates Made</span>
            <Edit3 className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400 font-mono">{totalUpdates}</p>
          <p className="text-[10px] text-amber-400/80 font-medium">Modified Specification Diffs</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Deletions Made</span>
            <Trash2 className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-rose-400 font-mono">{totalDeletions}</p>
          <p className="text-[10px] text-rose-400/80 font-medium">Removed Variants / Purges</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-1 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Gemini AI Syncs</span>
            <Sparkles className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-black text-purple-300 font-mono">{totalGeminiSyncs}</p>
          <p className="text-[10px] text-purple-400 font-medium">Daily Ingestion Pipeline</p>
        </div>
      </div>

      {/* Toolbar: Search, Filters & Action Buttons */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          
          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search actions, updates, deletions..."
              className="w-full bg-slate-800 border border-slate-700 text-xs text-white pl-9 pr-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Event Filter Pills */}
          <div className="flex items-center space-x-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 no-scrollbar">
            {['ALL', 'DATA_FETCH', 'CREATION', 'UPDATE', 'DELETION', 'GEMINI_SYNC'].map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap border ${
                  filterType === type
                    ? 'bg-blue-600 text-white border-blue-400 shadow-md'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {type === 'ALL' ? 'All Events' : type.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={handleExportCsv}
              className="flex items-center space-x-1 text-xs px-3 py-2 rounded-xl font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition"
              title="Export Ledger History to CSV"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handleClearLedger}
              className="flex items-center space-x-1 text-xs px-3 py-2 rounded-xl font-medium bg-rose-950/60 hover:bg-rose-900 border border-rose-800 text-rose-300 transition"
              title="Clear Ledger Entries (Admin Only)"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>Clear History</span>
            </button>
          </div>
        </div>
      </div>

      {/* Ledger Entries Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-blue-400" />
            <h3 className="text-sm font-bold text-white">Activity Ledger Timeline</h3>
            <span className="bg-slate-800 text-slate-300 text-xs px-2 py-0.5 rounded-full font-mono">
              {filteredEntries.length} Records
            </span>
          </div>

          <button
            onClick={fetchLedger}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition"
            title="Refresh Ledger"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-blue-400' : ''}`} />
          </button>
        </div>

        {isLoading && filteredEntries.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-3">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
            <p className="text-sm">Loading activity ledger entries from MySQL...</p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-3">
            <Info className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-sm font-medium text-slate-300">No ledger entries match your filter criteria.</p>
            <p className="text-xs text-slate-500">Perform a data fetch, record creation, update, or deletion to view entries here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Event Type</th>
                  <th className="py-3.5 px-4">Action Title</th>
                  <th className="py-3.5 px-4">Updates Made</th>
                  <th className="py-3.5 px-4">Deletions Made</th>
                  <th className="py-3.5 px-4">Source System</th>
                  <th className="py-3.5 px-4 text-right">Latency / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono text-[12px]">
                {filteredEntries.map((entry) => {
                  const formattedDate = entry.timestamp
                    ? new Date(entry.timestamp).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })
                    : 'N/A';

                  return (
                    <tr
                      key={entry.ledger_id}
                      onClick={() => setSelectedEntry(entry)}
                      className="hover:bg-slate-800/50 cursor-pointer transition"
                    >
                      {/* Date & Time */}
                      <td className="py-3 px-4 whitespace-nowrap text-slate-300">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{formattedDate}</span>
                        </div>
                      </td>

                      {/* Event Type Badge */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${getEventBadgeClass(entry.event_type)}`}>
                          {getEventIcon(entry.event_type)}
                          <span>{entry.event_type}</span>
                        </span>
                      </td>

                      {/* Action Title */}
                      <td className="py-3 px-4 font-sans font-bold text-white">
                        <div>{entry.action_title}</div>
                        {entry.details && (
                          <div className="text-[11px] text-slate-400 font-normal line-clamp-1">
                            {entry.details}
                          </div>
                        )}
                      </td>

                      {/* Updates Made */}
                      <td className="py-3 px-4 max-w-xs text-amber-300 font-sans">
                        <div className="truncate text-[11px]">
                          {entry.updates_made && entry.updates_made !== 'None' ? (
                            <span className="bg-amber-950/60 border border-amber-800/50 px-2 py-0.5 rounded text-amber-200">
                              {entry.updates_made}
                            </span>
                          ) : (
                            <span className="text-slate-500 font-mono">—</span>
                          )}
                        </div>
                      </td>

                      {/* Deletions Made */}
                      <td className="py-3 px-4 max-w-xs text-rose-300 font-sans">
                        <div className="truncate text-[11px]">
                          {entry.deletions_made && entry.deletions_made !== 'None' ? (
                            <span className="bg-rose-950/60 border border-rose-800/50 px-2 py-0.5 rounded text-rose-200">
                              {entry.deletions_made}
                            </span>
                          ) : (
                            <span className="text-slate-500 font-mono">—</span>
                          )}
                        </div>
                      </td>

                      {/* Source */}
                      <td className="py-3 px-4 whitespace-nowrap text-slate-400 font-sans text-[11px]">
                        <div className="flex items-center space-x-1">
                          <Server className="w-3 h-3 text-slate-500" />
                          <span>{entry.source}</span>
                        </div>
                      </td>

                      {/* Status & Latency */}
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="flex flex-col items-end">
                          <span className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded ${
                            entry.status === 'SUCCESS' ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'
                          }`}>
                            {entry.status}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {entry.duration_ms ? `${entry.duration_ms}ms` : '<1ms'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Entry Detail Drawer Modal */}
      {selectedEntry && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setSelectedEntry(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white font-bold text-sm bg-slate-800 px-2.5 py-1 rounded-lg"
            >
              ✕
            </button>

            <div className="space-y-1">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${getEventBadgeClass(selectedEntry.event_type)}`}>
                {getEventIcon(selectedEntry.event_type)}
                <span>{selectedEntry.event_type}</span>
              </span>
              <h3 className="text-lg font-bold text-white mt-2">
                {selectedEntry.action_title}
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Ledger ID: {selectedEntry.ledger_id} • {new Date(selectedEntry.timestamp).toLocaleString()}
              </p>
            </div>

            <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
              <div>
                <label className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Action Details</label>
                <p className="text-slate-200 mt-0.5">{selectedEntry.details || 'No detailed log provided.'}</p>
              </div>

              <div>
                <label className="text-amber-400 text-[10px] uppercase font-bold tracking-wider">Updates & Diffs Made</label>
                <div className="p-2.5 bg-amber-950/30 border border-amber-800/40 rounded-lg text-amber-200 mt-0.5 font-mono">
                  {selectedEntry.updates_made || 'None'}
                </div>
              </div>

              <div>
                <label className="text-rose-400 text-[10px] uppercase font-bold tracking-wider">Deletions & Purges Made</label>
                <div className="p-2.5 bg-rose-950/30 border border-rose-800/40 rounded-lg text-rose-200 mt-0.5 font-mono">
                  {selectedEntry.deletions_made || 'None'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                <div>
                  <span className="text-slate-400">Source:</span> <span className="text-slate-200 font-semibold">{selectedEntry.source}</span>
                </div>
                <div>
                  <span className="text-slate-400">Duration:</span> <span className="text-slate-200 font-semibold">{selectedEntry.duration_ms} ms</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setSelectedEntry(null)}
                className="bg-slate-800 hover:bg-slate-700 text-white text-xs px-4 py-2 rounded-xl font-bold transition"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
