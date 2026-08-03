import React, { useState } from 'react';
import { FlatVehicleRecord, Manufacturer } from '../types';
import { generateVehicleMasterCSV, generateResearchSummaryMD, generateManufacturersCheckedMD } from '../data/vehicleData';
import { Download, Copy, Check, FileCode, FileSpreadsheet, FileText, Database, ShieldCheck } from 'lucide-react';

interface DeliverablesManagerProps {
  records: FlatVehicleRecord[];
  manufacturers: Manufacturer[];
  modelsCount: number;
}

type ActiveDeliverable = 'vehicle_master_csv' | 'research_summary_md' | 'manufacturers_checked_md' | 'sql_ddl';

export const DeliverablesManager: React.FC<DeliverablesManagerProps> = ({
  records,
  manufacturers,
  modelsCount,
}) => {
  const [activeDeliverable, setActiveDeliverable] = useState<ActiveDeliverable>('vehicle_master_csv');
  const [copied, setCopied] = useState<boolean>(false);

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
          <span>SQL DDL Schema</span>
        </button>
      </div>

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
