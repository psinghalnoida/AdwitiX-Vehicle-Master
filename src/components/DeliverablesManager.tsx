import React, { useState } from 'react';
import { FlatVehicleRecord, Manufacturer } from '../types';
import { generateVehicleMasterCSV, generateResearchSummaryMD, generateManufacturersCheckedMD } from '../data/vehicleData';
import { Download, Copy, Check, FileCode, FileSpreadsheet, FileText, Database, ShieldCheck } from 'lucide-react';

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
  const [activeDeliverable, setActiveDeliverable] = useState<ActiveDeliverable>('vehicle_master_csv');
  const [copied, setCopied] = useState<boolean>(false);
  const [apiTestResult, setApiTestResult] = useState<string | null>(null);
  const [isTestingApi, setIsTestingApi] = useState<boolean>(false);

  const csvContent = generateVehicleMasterCSV(records);
  const summaryContent = generateResearchSummaryMD(manufacturers.length, modelsCount, records.length);
  const checkedContent = generateManufacturersCheckedMD(manufacturers);

  // Generate SQL DDL Schema
  const sqlContent = `-- ADWITIX Vehicle Master Database SQL DDL & Schema Export
-- Date: August 3, 2026

CREATE TABLE IF NOT EXISTS Manufacturer (
  Manufacturer_ID VARCHAR(16) PRIMARY KEY,
  Manufacturer_Name VARCHAR(64) NOT NULL,
  Website VARCHAR(255) NOT NULL,
  Country VARCHAR(64) NOT NULL
);

CREATE TABLE IF NOT EXISTS Model (
  Model_ID VARCHAR(16) PRIMARY KEY,
  Manufacturer_ID VARCHAR(16) REFERENCES Manufacturer(Manufacturer_ID),
  Model_Name VARCHAR(64) NOT NULL,
  Launch_Date DATE NOT NULL,
  Discontinued_Date VARCHAR(16) DEFAULT 'N/A',
  Body_Type VARCHAR(32) NOT NULL,
  Official_Model_URL VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS Variant (
  Variant_ID VARCHAR(16) PRIMARY KEY,
  Model_ID VARCHAR(16) REFERENCES Model(Model_ID),
  Variant_Name VARCHAR(64) NOT NULL,
  Fuel VARCHAR(32) NOT NULL,
  Transmission VARCHAR(32) NOT NULL,
  Drive VARCHAR(16) NOT NULL,
  Seats INT NOT NULL,
  Engine VARCHAR(32),
  Battery VARCHAR(32),
  Status VARCHAR(32) DEFAULT 'Current',
  Source VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS Specifications (
  Variant_ID VARCHAR(16) PRIMARY KEY REFERENCES Variant(Variant_ID),
  Power_PS DECIMAL(6,2),
  Torque_Nm DECIMAL(6,2),
  Fuel_Tank_L VARCHAR(32),
  Kerb_Weight_kg INT,
  Ground_Clearance_mm INT,
  Tyres VARCHAR(64)
);

CREATE TABLE IF NOT EXISTS Images (
  Image_ID VARCHAR(16) PRIMARY KEY,
  Variant_ID VARCHAR(16) REFERENCES Variant(Variant_ID),
  Image_Type VARCHAR(32) NOT NULL,
  Image_URL TEXT NOT NULL
);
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
    setApiTestResult('Executing live API request to server...');
    try {
      const opts: RequestInit = { method };
      if (body) {
        opts.headers = { 'Content-Type': 'application/json' };
        opts.body = JSON.stringify(body);
      }
      const res = await fetch(endpoint, opts);
      const contentType = res.headers.get('content-type');
      let resultText = '';
      if (contentType && contentType.includes('application/json')) {
        const json = await res.json();
        resultText = JSON.stringify(json, null, 2);
      } else {
        resultText = await res.text();
      }
      setApiTestResult(resultText);
    } catch (err: any) {
      setApiTestResult(`API Request Error: ${err.message}`);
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
            <span className="text-xs text-slate-400 font-mono">Status: Server Online (Port 3000)</span>
          </div>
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
