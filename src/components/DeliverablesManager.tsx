import React, { useState } from 'react';
import { FlatVehicleRecord, Manufacturer } from '../types';
import { useMarket } from '../context/MarketContext';
import { generateVehicleMasterCSV, generateResearchSummaryMD, generateManufacturersCheckedMD } from '../data/vehicleData';
import { Download, Copy, Check, FileCode, FileSpreadsheet, FileText, Database, ShieldCheck, Globe, AlertTriangle } from 'lucide-react';
import { fetchApi, getApiSetupHelp, getApiTargetLabel, getApiUrl, isApiBaseUrlConfigured } from '../lib/api';

interface DeliverablesManagerProps {
  records: FlatVehicleRecord[];
  manufacturers: Manufacturer[];
  modelsCount: number;
}

type ActiveDeliverable = 'vehicle_master_csv' | 'research_summary_md' | 'manufacturers_checked_md' | 'sql_ddl' | 'api_integration';

export const DeliverablesManager: React.FC<DeliverablesManagerProps> = ({
  records,
  manufacturers,
  modelsCount,
}) => {
  const { activeMarket } = useMarket();
  const [activeDeliverable, setActiveDeliverable] = useState<ActiveDeliverable>('vehicle_master_csv');
  const [copied, setCopied] = useState<boolean>(false);
  const [apiTestResult, setApiTestResult] = useState<string | null>(null);
  const [isTestingApi, setIsTestingApi] = useState<boolean>(false);

  const csvContent = generateVehicleMasterCSV(records);
  const summaryContent = generateResearchSummaryMD(manufacturers.length, modelsCount, records.length);
  const checkedContent = generateManufacturersCheckedMD(manufacturers);

  // Generate MySQL 8.0+ / InnoDB Database DDL Schema
  const sqlContent = `-- =============================================================================
-- ADWITIX Vehicle Intelligence Platform - Canonical MySQL Database Schema
-- Dialect: MySQL 8.0+ / MariaDB 10.5+ / Cloud SQL for MySQL / Amazon RDS
-- Engine: InnoDB | Character Set: utf8mb4 | Collation: utf8mb4_unicode_ci
-- Created: August 2026
-- =============================================================================

CREATE DATABASE IF NOT EXISTS \`adwitix_vehicle_db\` 
  DEFAULT CHARACTER SET utf8mb4 
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE \`adwitix_vehicle_db\`;

-- 1. OEM Manufacturer Master Table
CREATE TABLE IF NOT EXISTS \`vehicle_manufacturers\` (
  \`manufacturer_id\` VARCHAR(32) NOT NULL,
  \`manufacturer_name\` VARCHAR(128) NOT NULL,
  \`website\` VARCHAR(255) NOT NULL,
  \`country\` VARCHAR(64) NOT NULL DEFAULT 'Global',
  \`category\` VARCHAR(64) NOT NULL,
  \`oem_status\` VARCHAR(64) NOT NULL DEFAULT 'Active Operational',
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`manufacturer_id\`),
  KEY \`idx_oem_name\` (\`manufacturer_name\`),
  KEY \`idx_oem_category\` (\`category\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Vehicle Model Table
CREATE TABLE IF NOT EXISTS \`vehicle_models\` (
  \`model_id\` VARCHAR(32) NOT NULL,
  \`manufacturer_id\` VARCHAR(32) NOT NULL,
  \`model_name\` VARCHAR(128) NOT NULL,
  \`category\` VARCHAR(64) NOT NULL,
  \`body_type\` VARCHAR(64) NOT NULL,
  \`launch_date\` DATE DEFAULT NULL,
  \`discontinued_date\` VARCHAR(32) DEFAULT 'N/A',
  \`official_model_url\` VARCHAR(255) NOT NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`model_id\`),
  KEY \`idx_model_oem\` (\`manufacturer_id\`),
  KEY \`idx_model_name\` (\`model_name\`),
  CONSTRAINT \`fk_models_manufacturer\` FOREIGN KEY (\`manufacturer_id\`) 
    REFERENCES \`vehicle_manufacturers\` (\`manufacturer_id\`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Vehicle Variant Table
CREATE TABLE IF NOT EXISTS \`vehicle_variants\` (
  \`variant_id\` VARCHAR(32) NOT NULL,
  \`model_id\` VARCHAR(32) NOT NULL,
  \`variant_name\` VARCHAR(128) NOT NULL,
  \`fuel_type\` VARCHAR(32) NOT NULL,
  \`transmission\` VARCHAR(32) NOT NULL,
  \`drive_type\` VARCHAR(32) NOT NULL DEFAULT 'FWD',
  \`seating_capacity\` INT NOT NULL DEFAULT 5,
  \`engine_cc\` VARCHAR(32) DEFAULT NULL,
  \`battery_capacity_kwh\` VARCHAR(32) DEFAULT NULL,
  \`status\` VARCHAR(32) NOT NULL DEFAULT 'Current',
  \`source\` VARCHAR(255) DEFAULT NULL,
  \`source_confidence\` VARCHAR(64) NOT NULL DEFAULT 'OEM_OFFICIAL',
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`variant_id\`),
  KEY \`idx_variant_model\` (\`model_id\`),
  KEY \`idx_variant_fuel\` (\`fuel_type\`),
  CONSTRAINT \`fk_variants_model\` FOREIGN KEY (\`model_id\`) 
    REFERENCES \`vehicle_models\` (\`model_id\`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Vehicle Specifications & Salvage Table
CREATE TABLE IF NOT EXISTS \`vehicle_specifications\` (
  \`spec_id\` BIGINT UNSIGNED AUTO_INCREMENT NOT NULL,
  \`variant_id\` VARCHAR(32) NOT NULL,
  \`power_ps\` VARCHAR(32) DEFAULT NULL,
  \`torque_nm\` VARCHAR(32) DEFAULT NULL,
  \`ground_clearance_mm\` VARCHAR(32) DEFAULT NULL,
  \`payload_capacity_kg\` VARCHAR(32) DEFAULT NULL,
  \`typical_scrap_weight_kg\` INT NOT NULL DEFAULT 1000,
  \`major_assemblies\` TEXT DEFAULT NULL,
  \`high_value_parts\` TEXT DEFAULT NULL,
  \`known_salvage_demand\` VARCHAR(64) DEFAULT 'Medium',
  PRIMARY KEY (\`spec_id\`),
  UNIQUE KEY \`uk_spec_variant\` (\`variant_id\`),
  CONSTRAINT \`fk_specs_variant\` FOREIGN KEY (\`variant_id\`) 
    REFERENCES \`vehicle_variants\` (\`variant_id\`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Commodity River Market Ingestion Table
CREATE TABLE IF NOT EXISTS \`commodity_river\` (
  \`feed_id\` VARCHAR(32) NOT NULL,
  \`timestamp\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`category\` VARCHAR(64) NOT NULL,
  \`item_name\` VARCHAR(128) NOT NULL,
  \`unit\` VARCHAR(32) NOT NULL DEFAULT '₹/kg',
  \`rate_inr\` DECIMAL(12,2) NOT NULL,
  \`market_source\` VARCHAR(255) NOT NULL,
  \`quality_grade\` VARCHAR(128) DEFAULT NULL,
  \`verification_status\` VARCHAR(32) NOT NULL DEFAULT 'Verified',
  PRIMARY KEY (\`feed_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Valuation History Ledger Table
CREATE TABLE IF NOT EXISTS \`valuation_history\` (
  \`history_id\` VARCHAR(32) NOT NULL,
  \`date_timestamp\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`variant_id\` VARCHAR(32) NOT NULL,
  \`kerb_weight_kg\` INT NOT NULL,
  \`ferrous_value_inr\` DECIMAL(12,2) NOT NULL,
  \`non_ferrous_value_inr\` DECIMAL(12,2) NOT NULL,
  \`pgm_assemblies_value_inr\` DECIMAL(12,2) NOT NULL,
  \`total_recovery_value_trv_inr\` DECIMAL(12,2) NOT NULL,
  \`verification_flag\` VARCHAR(64) NOT NULL DEFAULT 'Clean Water (100% Verified)',
  PRIMARY KEY (\`history_id\`),
  KEY \`idx_history_variant\` (\`variant_id\`),
  CONSTRAINT \`fk_history_variant\` FOREIGN KEY (\`variant_id\`) 
    REFERENCES \`vehicle_variants\` (\`variant_id\`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

  const apiIntegrationDoc = `# ADWITIX REST API Data Pipeline & Downstream Integration Specification
# Base Server URL: ${window.location.origin}

1. COLLECT VEHICLE MASTER SPECIFICATIONS (JSON or CSV)
   GET ${window.location.origin}/api/v1/export/master-data?format=json
   GET ${window.location.origin}/api/v1/export/master-data?format=csv&category=Passenger%20Vehicle

2. COLLECT DAILY COMMODITY RIVER MARKET FEEDS (Mandis, MCX Metals, PGM Fixings)
   GET ${window.location.origin}/api/v1/export/river-feed?format=json
   GET ${window.location.origin}/api/v1/export/river-feed?format=csv

3. COLLECT PROGRESSIVE HISTORICAL RECOVERY VALUATIONS
   GET ${window.location.origin}/api/v1/export/valuation-history?format=json

4. REAL-TIME CONCOCTION RECOVERY VALUATION CALCULATOR
   POST ${window.location.origin}/api/v1/concoction/calculate
   Headers: Content-Type: application/json
   Body: { "kerb_weight_kg": 1400, "body_type": "SUV", "steel_rate_per_kg": 38.5, "alum_rate_per_kg": 218.4 }

5. DATABASE SCHEMA DDL SCRIPT DOWNLOAD
   GET ${window.location.origin}/api/v1/schema/ddl

--------------------------------------------------------------------------------
PYTHON INTEGRATION EXAMPLE (ETL / Pandas Data Pipeline)
--------------------------------------------------------------------------------
import requests
import pandas as pd

# Fetch Master Records
url = "${window.location.origin}/api/v1/export/master-data?format=json"
response = requests.get(url)
data = response.json()

if data.get("success"):
    df = pd.DataFrame(data["data"])
    print(f"Ingested {len(df)} canonical vehicle records from ADWITIX DB.")
    df.to_sql("vehicle_master_staging", con=engine, if_exists="replace")

--------------------------------------------------------------------------------
cURL DIRECT COMMAND
--------------------------------------------------------------------------------
curl -X GET "${window.location.origin}/api/v1/export/master-data?format=json" -H "Accept: application/json"
`;

  let currentText = csvContent;
  let filename = 'vehicle_master.csv';
  let mimeType = 'text/csv';

  if (activeDeliverable === 'research_summary_md') {
    currentText = summaryContent;
    filename = 'research_summary.md';
    mimeType = 'text/markdown';
  } else if (activeDeliverable === 'manufacturers_checked_md') {
    currentText = checkedContent;
    filename = 'manufacturers_checked.md';
    mimeType = 'text/markdown';
  } else if (activeDeliverable === 'sql_ddl') {
    currentText = sqlContent;
    filename = 'schema_ddl.sql';
    mimeType = 'application/sql';
  } else if (activeDeliverable === 'api_integration') {
    currentText = apiIntegrationDoc;
    filename = 'adwitix_api_spec.txt';
    mimeType = 'text/plain';
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(currentText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([currentText], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunTestApi = async (endpoint: string, method: string = 'GET', body?: any) => {
    setIsTestingApi(true);
    setApiTestResult(`Executing live API request to ${getApiUrl(endpoint)} ...`);
    try {
      const opts: RequestInit = { method };
      if (body) {
        opts.headers = { 'Content-Type': 'application/json' };
        opts.body = JSON.stringify(body);
      }
      const res = await fetchApi(endpoint, opts);
      const contentType = res.headers.get('content-type');
      let resultText = '';
      if (contentType && contentType.includes('application/json')) {
        const json = await res.json();
        resultText = JSON.stringify(json, null, 2);
      } else {
        resultText = await res.text();
      }
      if (!res.ok) {
        resultText = `Request failed (${res.status} ${res.statusText}) against ${getApiUrl(endpoint)}\n\n${resultText}\n\n${getApiSetupHelp()}`;
      }
      setApiTestResult(resultText);
    } catch (err: any) {
      setApiTestResult(`API Request Error against ${getApiUrl(endpoint)}: ${err.message}\n\n${getApiSetupHelp()}`);
    } finally {
      setIsTestingApi(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">ADWITIX Official Deliverables & Reports</h2>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Download canonical artifacts: <code className="text-emerald-400 font-mono font-bold">vehicle_master.csv</code>, <code className="text-blue-400 font-mono font-bold">research_summary.md</code>, and <code className="text-indigo-400 font-mono font-bold">manufacturers_checked.md</code>.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopy}
            className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-3.5 py-2 rounded-xl font-medium transition border border-slate-700"
            id="btn-copy-deliverable"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
            <span>{copied ? 'Copied!' : 'Copy Raw Text'}</span>
          </button>

          <button
            onClick={handleDownload}
            className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-4 py-2 rounded-xl font-semibold transition shadow-lg shadow-emerald-600/20"
            id="btn-download-deliverable"
          >
            <Download className="w-4 h-4" />
            <span>Download {filename}</span>
          </button>
        </div>
      </div>

      {/* Deliverable Tab Buttons */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          onClick={() => setActiveDeliverable('vehicle_master_csv')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition ${
            activeDeliverable === 'vehicle_master_csv'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
          }`}
          id="tab-csv"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>1. vehicle_master.csv</span>
        </button>

        <button
          onClick={() => setActiveDeliverable('research_summary_md')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition ${
            activeDeliverable === 'research_summary_md'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
          }`}
          id="tab-summary-md"
        >
          <FileText className="w-4 h-4" />
          <span>2. research_summary.md</span>
        </button>

        <button
          onClick={() => setActiveDeliverable('manufacturers_checked_md')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition ${
            activeDeliverable === 'manufacturers_checked_md'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
          }`}
          id="tab-checked-md"
        >
          <FileText className="w-4 h-4" />
          <span>3. manufacturers_checked.md</span>
        </button>

        <button
          onClick={() => setActiveDeliverable('sql_ddl')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition ${
            activeDeliverable === 'sql_ddl'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
          }`}
          id="tab-sql-ddl"
        >
          <Database className="w-4 h-4" />
          <span>4. SQL DDL Schema</span>
        </button>

        <button
          onClick={() => setActiveDeliverable('api_integration')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition ${
            activeDeliverable === 'api_integration'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
          }`}
          id="tab-api-integration"
        >
          <FileCode className="w-4 h-4" />
          <span>5. REST API & Integration Pipeline</span>
        </button>
      </div>

      {/* Interactive API Console if API tab selected */}
      {activeDeliverable === 'api_integration' && (
        <div className="bg-slate-900 border border-purple-500/30 rounded-2xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-purple-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse"></span>
              Live API Pipeline Console
            </h3>
            <span className="text-xs text-slate-400 font-mono">API Target: {getApiTargetLabel()}</span>
          </div>
          {!isApiBaseUrlConfigured && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-950/40 p-3 text-xs text-amber-100">
              <AlertTriangle className="w-4 h-4 text-amber-300 mt-0.5 flex-shrink-0" />
              <span>
                This frontend is currently using same-origin <code>/api</code> routes. For a Vercel-hosted demo, set <code>VITE_API_BASE_URL</code> to the deployed backend origin so these test calls do not hit the static frontend host.
              </span>
            </div>
          )}
          <p className="text-xs text-slate-300">
            Click any button below to trigger a live REST API call directly to the ADWITIX backend server and inspect the JSON response:
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <button
              onClick={() => handleRunTestApi('/api/v1/export/master-data?format=json')}
              disabled={isTestingApi}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-medium text-left transition flex flex-col gap-0.5"
            >
              <span className="text-[10px] text-emerald-400 font-mono font-bold">GET /api/v1/export/master-data</span>
              <span className="text-[11px] font-semibold text-slate-200">Fetch Master Specs JSON</span>
            </button>

            <button
              onClick={() => handleRunTestApi('/api/v1/export/river-feed?format=json')}
              disabled={isTestingApi}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-medium text-left transition flex flex-col gap-0.5"
            >
              <span className="text-[10px] text-emerald-400 font-mono font-bold">GET /api/v1/export/river-feed</span>
              <span className="text-[11px] font-semibold text-slate-200">Fetch Commodity River Feeds</span>
            </button>

            <button
              onClick={() => handleRunTestApi('/api/v1/export/valuation-history?format=json')}
              disabled={isTestingApi}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-medium text-left transition flex flex-col gap-0.5"
            >
              <span className="text-[10px] text-emerald-400 font-mono font-bold">GET /api/v1/export/valuation-history</span>
              <span className="text-[11px] font-semibold text-slate-200">Fetch Valuation Logs</span>
            </button>

            <button
              onClick={() => handleRunTestApi('/api/v1/concoction/calculate', 'POST', { kerb_weight_kg: 1400, body_type: 'SUV', steel_rate_per_kg: 38.5, alum_rate_per_kg: 218.4 })}
              disabled={isTestingApi}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-medium text-left transition flex flex-col gap-0.5"
            >
              <span className="text-[10px] text-purple-400 font-mono font-bold">POST /api/v1/concoction/calculate</span>
              <span className="text-[11px] font-semibold text-slate-200">Test Real-time Valuation</span>
            </button>
          </div>

          {apiTestResult && (
            <div className="bg-slate-950 border border-purple-500/20 rounded-xl p-3">
              <div className="flex items-center justify-between text-[11px] font-mono text-purple-400 font-bold mb-1.5 pb-1 border-b border-slate-800">
                <span>API Server Response Payload</span>
                <button onClick={() => setApiTestResult(null)} className="text-slate-500 hover:text-slate-300">Clear</button>
              </div>
              <pre className="text-[11px] font-mono text-slate-300 leading-snug overflow-x-auto max-h-48 overflow-y-auto">
                {apiTestResult}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Text Preview Display */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 shadow-2xl overflow-hidden relative">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3 text-xs text-slate-400 font-mono">
          <span className="flex items-center gap-1.5 font-bold text-slate-300">
            <FileCode className="w-4 h-4 text-blue-400" />
            Preview: {filename}
          </span>
          <span>{currentText.split('\n').length} lines • {(currentText.length / 1024).toFixed(1)} KB</span>
        </div>

        <pre className="text-xs font-mono text-slate-300 leading-relaxed overflow-x-auto max-h-[500px] overflow-y-auto p-3 bg-slate-900/90 rounded-xl border border-slate-800/80 selection:bg-blue-500 selection:text-white">
          {currentText}
        </pre>
      </div>
    </div>
  );
};
