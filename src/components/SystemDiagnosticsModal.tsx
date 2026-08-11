import React, { useState, useEffect } from 'react';
import { Database, ShieldCheck, Activity, RefreshCw, X, Server, CheckCircle2, AlertTriangle, Clock, Copy, Check, Terminal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ConnectionLog {
  id: string;
  timestamp: string;
  status: 'SUCCESS' | 'FAILED';
  target: string;
  latency_ms: number;
  error_message?: string;
}

interface DiagnosticsData {
  success: boolean;
  status: 'ONLINE' | 'STANDBY_FALLBACK' | 'ERROR';
  mode: string;
  target_host: string;
  target_port: number;
  target_db: string;
  masked_connection_url: string;
  latency_ms: number;
  timestamp: string;
  error_details?: string;
  table_counts: {
    vehicle_manufacturers: number;
    vehicle_models: number;
    vehicle_variants: number;
    vehicle_specifications: number;
    commodity_river: number;
    valuation_recipes: number;
    valuation_history: number;
  };
  verification: string;
  connection_logs?: ConnectionLog[];
}

interface SystemDiagnosticsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SystemDiagnosticsModal: React.FC<SystemDiagnosticsModalProps> = ({ isOpen, onClose }) => {
  const [data, setData] = useState<DiagnosticsData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'import'>('overview');
  
  // Import state
  const [importInput, setImportInput] = useState<string>('');
  const [importing, setImporting] = useState<boolean>(false);
  const [importStatus, setImportStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [copiedScript, setCopiedScript] = useState<string | null>(null);

  const fetchDiagnostics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/diagnostics');
      if (!res.ok) {
        throw new Error(`Diagnostics endpoint returned HTTP ${res.status}`);
      }
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchDiagnostics();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyReport = () => {
    if (!data) return;
    const report = JSON.stringify(data, null, 2);
    navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const nodeScript = `// Node.js script to extract MySQL data from your local machine
// Run: npm install mysql2 && node extract.js
const mysql = require('mysql2/promise');
const fs = require('fs');

async function extractData() {
  const connection = await mysql.createConnection({
    host: '62.72.28.32',
    port: 3306,
    user: 'u619498811_live_survey',
    password: '*1VQ|zqP',
    database: 'u619498811_live_survey'
  });

  const [mfg] = await connection.query('SELECT * FROM vehicle_manufacturers');
  const [models] = await connection.query('SELECT * FROM vehicle_models');
  const [variants] = await connection.query('SELECT * FROM vehicle_variants');

  fs.writeFileSync('adwitix_exported_db.json', JSON.stringify({ mfg, models, variants }, null, 2));
  console.log('Export complete! Copy content of adwitix_exported_db.json into ADWITIX.');
  await connection.end();
}

extractData().catch(console.error);`;

  const pythonScript = `# Python script to extract MySQL data to CSV/JSON
# Run: pip install mysql-connector-python pandas
import mysql.connector
import pandas as pd
import json

db = mysql.connector.connect(
    host="62.72.28.32",
    port=3306,
    user="u619498811_live_survey",
    password="*1VQ|zqP",
    database="u619498811_live_survey"
)

cursor = db.cursor(dictionary=True)
cursor.execute("SELECT * FROM vehicle_manufacturers")
rows = cursor.fetchall()

with open("adwitix_db_export.json", "w") as f:
    json.dump(rows, f, indent=2, default=str)

print("Export finished! Upload or paste adwitix_db_export.json into ADWITIX.")`;

  const handleCopyScript = (scriptText: string, type: string) => {
    navigator.clipboard.writeText(scriptText);
    setCopiedScript(type);
    setTimeout(() => setCopiedScript(null), 2000);
  };

  const handleBulkImport = async () => {
    if (!importInput.trim()) return;
    setImporting(true);
    setImportStatus(null);

    try {
      let payload: any = {};
      const trimmed = importInput.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        const parsed = JSON.parse(trimmed);
        payload = Array.isArray(parsed) ? { records: parsed } : parsed;
      } else {
        payload = { csv: trimmed };
      }

      const res = await fetch('/api/v1/import/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setImportStatus({
          success: true,
          message: json.message || `Imported ${json.imported_count} records successfully!`,
        });
        setImportInput('');
        fetchDiagnostics(); // Refresh counts
      } else {
        setImportStatus({
          success: false,
          message: json.message || 'Import failed. Check format.',
        });
      }
    } catch (err) {
      setImportStatus({
        success: false,
        message: `Parse or request error: ${(err as Error).message}`,
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-slate-900 border border-slate-700/80 text-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]"
          id="system-diagnostics-modal"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-slate-700/70">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
                <Activity className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  System Diagnostics & DB Inspector
                </h2>
                <p className="text-xs text-slate-400">
                  Target MySQL Host: <span className="font-mono text-slate-300">103.25.128.136:3306</span>
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              id="close-diagnostics-btn"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-slate-700/70 bg-slate-900/90 px-6 pt-2">
            <button
              onClick={() => setActiveTab('overview')}
              className={`pb-2.5 px-4 text-xs font-bold transition border-b-2 flex items-center gap-2 ${
                activeTab === 'overview'
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="w-4 h-4" /> System Health & Logs
            </button>
            <button
              onClick={() => setActiveTab('import')}
              className={`pb-2.5 px-4 text-xs font-bold transition border-b-2 flex items-center gap-2 ${
                activeTab === 'import'
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Terminal className="w-4 h-4" /> Extract & Import Data (CSV/JSON)
            </button>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1">
            {activeTab === 'import' ? (
              <div className="space-y-6">
                {/* Step 1: Local Extraction Script */}
                <div className="bg-slate-800/60 rounded-xl border border-slate-700/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                        <Terminal className="w-4 h-4" /> Step 1: Run Extraction Script on Your Machine
                      </h3>
                      <p className="text-xs text-slate-300 mt-1">
                        Since <span className="font-mono text-amber-300">62.72.28.32:3306</span> is blocked by Cloud Run network sandbox, copy and run this script locally where your network can reach MySQL.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Node.js Script */}
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-blue-400">Node.js Script (mysql2)</span>
                        <button
                          onClick={() => handleCopyScript(nodeScript, 'node')}
                          className="text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 py-1 rounded flex items-center gap-1 transition"
                        >
                          {copiedScript === 'node' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedScript === 'node' ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <pre className="text-[10px] font-mono text-slate-300 bg-slate-900 p-2 rounded max-h-32 overflow-y-auto overflow-x-auto leading-relaxed">
                        {nodeScript}
                      </pre>
                    </div>

                    {/* Python Script */}
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-400">Python Script (mysql-connector)</span>
                        <button
                          onClick={() => handleCopyScript(pythonScript, 'python')}
                          className="text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 py-1 rounded flex items-center gap-1 transition"
                        >
                          {copiedScript === 'python' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedScript === 'python' ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <pre className="text-[10px] font-mono text-slate-300 bg-slate-900 p-2 rounded max-h-32 overflow-y-auto overflow-x-auto leading-relaxed">
                        {pythonScript}
                      </pre>
                    </div>
                  </div>
                </div>

                {/* Step 2: Paste / Upload CSV or JSON */}
                <div className="bg-slate-800/60 rounded-xl border border-slate-700/60 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Database className="w-4 h-4" /> Step 2: Paste / Upload Exported CSV or JSON Data
                  </h3>
                  <p className="text-xs text-slate-300">
                    Paste raw CSV lines (e.g., <code className="text-amber-300 font-mono">Category,Manufacturer_Name,Model_Name,Variant_Name</code>) or a JSON array of vehicle objects below to import into ADWITIX.
                  </p>

                  <textarea
                    rows={6}
                    value={importInput}
                    onChange={(e) => setImportInput(e.target.value)}
                    placeholder='Paste CSV or JSON array here...\n\nExample CSV:\nCategory,Manufacturer_Name,Model_Name,Variant_Name,Fuel_Type\nPassenger Vehicle,Hyundai,Creta,SX (O),Petrol'
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                  />

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      {importInput ? `${importInput.length} characters ready` : 'Supports both CSV headers and JSON arrays'}
                    </span>
                    <button
                      onClick={handleBulkImport}
                      disabled={importing || !importInput.trim()}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
                    >
                      {importing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
                      <span>{importing ? 'Importing Records...' : 'Import Data into ADWITIX'}</span>
                    </button>
                  </div>

                  {importStatus && (
                    <div
                      className={`p-3 rounded-lg border text-xs font-mono ${
                        importStatus.success
                          ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                          : 'bg-red-950/60 border-red-500/50 text-red-300'
                      }`}
                    >
                      {importStatus.message}
                    </div>
                  )}
                </div>
              </div>
            ) : loading ? (
              <div className="py-12 flex flex-col items-center justify-center space-y-3">
                <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
                <p className="text-sm font-medium text-slate-300">Pinging MySQL Host at 62.72.28.32:3306...</p>
              </div>
            ) : error ? (
              <div className="p-4 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-sm flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Failed to load diagnostics API</p>
                  <p className="text-xs text-red-300 mt-1">{error}</p>
                </div>
              </div>
            ) : data ? (
              <>
                {/* Status Banner */}
                <div
                  className={`p-4 rounded-xl border flex items-center justify-between ${
                    data.status === 'ONLINE'
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                      : 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    {data.status === 'ONLINE' ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0" />
                    )}
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm">
                          {data.status === 'ONLINE' ? 'MySQL Database Online' : 'Remote DB Network Standby / Fallback'}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            data.status === 'ONLINE'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {data.status}
                        </span>
                      </div>
                      <p className="text-xs mt-0.5 text-slate-300">{data.mode}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-semibold text-slate-400 flex items-center justify-end gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-400" /> Latency
                    </div>
                    <div className="text-base font-bold font-mono text-white">{data.latency_ms} ms</div>
                  </div>
                </div>

                {/* Connection Target Details */}
                <div className="bg-slate-800/60 rounded-xl border border-slate-700/60 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Server className="w-4 h-4 text-blue-400" /> Database Connection Target
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-700/50">
                      <span className="text-slate-400 block mb-1">Host & Port</span>
                      <span className="font-mono text-blue-300 font-semibold">{data.target_host}:{data.target_port}</span>
                    </div>
                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-700/50">
                      <span className="text-slate-400 block mb-1">Database Name</span>
                      <span className="font-mono text-emerald-300 font-semibold">{data.target_db}</span>
                    </div>
                  </div>
                  <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-700/50">
                    <span className="text-slate-400 block mb-1">Connection String</span>
                    <span className="font-mono text-slate-300 text-[11px] break-all">{data.masked_connection_url}</span>
                  </div>
                </div>

                {/* Table Row Counts */}
                <div className="bg-slate-800/60 rounded-xl border border-slate-700/60 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-indigo-400" /> Table Entity Row Counts
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/50 flex justify-between items-center">
                      <span className="text-slate-400">Manufacturers</span>
                      <span className="font-mono font-bold text-white bg-slate-800 px-2 py-0.5 rounded">
                        {data.table_counts.vehicle_manufacturers}
                      </span>
                    </div>
                    <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/50 flex justify-between items-center">
                      <span className="text-slate-400">Models</span>
                      <span className="font-mono font-bold text-blue-400 bg-slate-800 px-2 py-0.5 rounded">
                        {data.table_counts.vehicle_models}
                      </span>
                    </div>
                    <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/50 flex justify-between items-center">
                      <span className="text-slate-400">Variants</span>
                      <span className="font-mono font-bold text-emerald-400 bg-slate-800 px-2 py-0.5 rounded">
                        {data.table_counts.vehicle_variants}
                      </span>
                    </div>
                    <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/50 flex justify-between items-center">
                      <span className="text-slate-400">Specifications</span>
                      <span className="font-mono font-bold text-amber-400 bg-slate-800 px-2 py-0.5 rounded">
                        {data.table_counts.vehicle_specifications}
                      </span>
                    </div>
                    <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/50 flex justify-between items-center">
                      <span className="text-slate-400">River Feeds</span>
                      <span className="font-mono font-bold text-indigo-400 bg-slate-800 px-2 py-0.5 rounded">
                        {data.table_counts.commodity_river}
                      </span>
                    </div>
                    <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/50 flex justify-between items-center">
                      <span className="text-slate-400">Valuation Logs</span>
                      <span className="font-mono font-bold text-purple-400 bg-slate-800 px-2 py-0.5 rounded">
                        {data.table_counts.valuation_history}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Connection Logs Dashboard */}
                <div className="bg-slate-800/60 rounded-xl border border-slate-700/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Terminal className="w-4 h-4 text-emerald-400" /> Connection Attempt Audit Log (Last 5 Pings)
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono">Target: 62.72.28.32:3306</span>
                  </div>

                  {data.connection_logs && data.connection_logs.length > 0 ? (
                    <div className="space-y-2">
                      {data.connection_logs.map((log) => (
                        <div
                          key={log.id}
                          className="bg-slate-900/90 p-3 rounded-lg border border-slate-700/50 flex flex-col space-y-1 text-xs font-mono"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  log.status === 'SUCCESS'
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                    : 'bg-red-500/20 text-red-300 border border-red-500/40'
                                }`}
                              >
                                {log.status}
                              </span>
                              <span className="text-slate-300">{log.target}</span>
                            </div>
                            <div className="flex items-center space-x-3 text-slate-400">
                              <span>{log.latency_ms} ms</span>
                              <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                            </div>
                          </div>

                          {log.error_message && (
                            <div className="text-[11px] text-red-300/90 bg-red-950/30 p-2 rounded border border-red-900/40 mt-1 break-all">
                              {log.error_message}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No connection log entries recorded yet.</p>
                  )}
                </div>

                {/* Verification & Timestamp */}
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-[11px] text-slate-400 flex items-center justify-between font-mono">
                  <div className="flex items-center space-x-1.5 text-slate-300">
                    <Terminal className="w-3.5 h-3.5 text-slate-400" />
                    <span>{data.verification}</span>
                  </div>
                  <span>{new Date(data.timestamp).toLocaleTimeString()}</span>
                </div>
              </>
            ) : null}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-slate-800/80 border-t border-slate-700/70 flex items-center justify-between">
            <button
              onClick={handleCopyReport}
              disabled={!data}
              className="flex items-center space-x-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/60 transition disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Copied JSON</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-400" />
                  <span>Copy Report</span>
                </>
              )}
            </button>

            <div className="flex items-center space-x-2">
              <button
                onClick={fetchDiagnostics}
                disabled={loading}
                className="flex items-center space-x-1.5 text-xs font-semibold px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition shadow-lg shadow-blue-600/20 disabled:opacity-50"
                id="test-connection-btn"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span>Test Connection & Refresh</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
