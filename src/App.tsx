import React, { useState, useMemo, useEffect } from 'react';
import {
  Lock,
  ShieldCheck,
  Layers,
  GitFork,
  Scale,
  BrainCircuit,
  FileText,
  Sparkles,
  PlusCircle,
  KeyRound,
  Unlock,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import {
  Manufacturer,
  VehicleModel,
  Variant,
  Specification,
  VehicleImage,
  FlatVehicleRecord,
  ActiveTab
} from './types';
import {
  INITIAL_MANUFACTURERS,
  INITIAL_MODELS,
  INITIAL_VARIANTS,
  INITIAL_SPECIFICATIONS,
  INITIAL_IMAGES,
  getFlatVehicleRecords
} from './data/vehicleData';

import { Header } from './components/Header';
import { CanonicalIdentityRegistry } from './components/CanonicalIdentityRegistry';
import { AssemblyMasterViewer } from './components/AssemblyMasterViewer';
import { StatsDashboard } from './components/StatsDashboard';
import { MasterTableViewer } from './components/MasterTableViewer';
import { RelationalSchema } from './components/RelationalSchema';
import { VariantComparator } from './components/VariantComparator';
import { DeliverablesManager } from './components/DeliverablesManager';
import { ResearchEngine } from './components/ResearchEngine';
import { RiverConcoctionEngine } from './components/RiverConcoctionEngine';
import { PublicValuationQuery } from './components/PublicValuationQuery';
import { AddRecordModal } from './components/AddRecordModal';
import { DetailModal } from './components/DetailModal';
import { AdminAuthModal } from './components/AdminAuthModal';
import { fetchApi, getApiSetupHelp, getApiTargetLabel, safeFetchApiJson } from './lib/api';

export default function App() {
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>(INITIAL_MANUFACTURERS);
  const [models, setModels] = useState<VehicleModel[]>(INITIAL_MODELS);
  const [variants, setVariants] = useState<Variant[]>(INITIAL_VARIANTS);
  const [specifications, setSpecifications] = useState<Specification[]>(INITIAL_SPECIFICATIONS);
  const [images, setImages] = useState<VehicleImage[]>(INITIAL_IMAGES);

  const [customFlatRecords, setCustomFlatRecords] = useState<FlatVehicleRecord[]>([]);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [isFetchingData, setIsFetchingData] = useState<boolean>(false);
  const [lastFetchTime, setLastFetchTime] = useState<Date | null>(new Date());
  const [backendNotice, setBackendNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('public_query');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [selectedVariantIdsForComp, setSelectedVariantIdsForComp] = useState<string[]>([]);
  const [detailRecord, setDetailRecord] = useState<FlatVehicleRecord | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // Admin Security Key State (mPIN: 4148)
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);

  const [initialFuelFilter, setInitialFuelFilter] = useState<string>('All');
  const [initialBodyFilter, setInitialBodyFilter] = useState<string>('All');

  // Function to reload live data from Backend REST APIs
  const fetchLiveData = async () => {
    setIsFetchingData(true);
    try {
      const [mfgRes, modRes, varRes, specRes] = await Promise.all([
        safeFetchApiJson('/api/v1/manufacturers'),
        safeFetchApiJson('/api/v1/models'),
        safeFetchApiJson('/api/v1/variants'),
        safeFetchApiJson('/api/v1/specifications'),
      ]);

      if (mfgRes.data?.data?.length) setManufacturers(mfgRes.data.data);
      if (modRes.data?.data?.length) setModels(modRes.data.data);
      if (varRes.data?.data?.length) setVariants(varRes.data.data);
      if (specRes.data?.data?.length) setSpecifications(specRes.data.data);

      const failedResources = [
        mfgRes.error ? 'manufacturers' : null,
        modRes.error ? 'models' : null,
        varRes.error ? 'variants' : null,
        specRes.error ? 'specifications' : null,
      ].filter(Boolean);

      const hasSuccessfulResponse = [mfgRes, modRes, varRes, specRes].some(res => !res.error);

      if (hasSuccessfulResponse) {
        setIsLiveConnected(true);
        setLastFetchTime(new Date());
        setBackendNotice(
          failedResources.length
            ? `Some live catalog endpoints failed (${failedResources.join(', ')}). Showing bundled demo data where needed. API target: ${getApiTargetLabel()}. ${getApiSetupHelp()}`
            : null
        );
      } else {
        setIsLiveConnected(false);
        setBackendNotice(
          `Live backend unavailable. Showing bundled demo catalog data instead of fresh server data. API target: ${getApiTargetLabel()}. ${getApiSetupHelp()}`
        );
      }
    } catch (err) {
      console.warn('Live backend data connection status:', err);
      setIsLiveConnected(false);
      setBackendNotice(
        `Live backend unavailable. Showing bundled demo catalog data instead of fresh server data. API target: ${getApiTargetLabel()}. ${getApiSetupHelp()}`
      );
    } finally {
      setIsFetchingData(false);
    }
  };

  // Load Live Data on Mount
  useEffect(() => {
    fetchLiveData();
  }, []);

  const handleAuthenticateAdmin = (mpin: string): boolean => {
    if (mpin === '4148') {
      setIsAdminAuthenticated(true);
      return true;
    }
    return false;
  };

  const handleAdminLogout = () => {
    setIsAdminAuthenticated(false);
  };

  const handleProtectedOpenAddModal = () => {
    if (!isAdminAuthenticated) {
      setIsAdminModalOpen(true);
    } else {
      setIsAddModalOpen(true);
    }
  };

  // Compute all flat records
  const allFlatRecords = useMemo(() => {
    const defaultRecords = getFlatVehicleRecords(manufacturers, models, variants, specifications);
    return [...defaultRecords, ...customFlatRecords];
  }, [manufacturers, models, variants, specifications, customFlatRecords]);

  // Handle adding a record from modal (posts live to backend)
  const handleAddRecord = async (newRecord: FlatVehicleRecord) => {
    setCustomFlatRecords(prev => [newRecord, ...prev]);

    // Send to live server API
    try {
      const res = await fetchApi('/api/v1/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRecord)
      });
      if (!res.ok) {
        console.warn(`Record post API returned status ${res.status}`);
      }
    } catch (e) {
      console.warn('Backend API temporarily unreachable, saved record locally in state:', e);
    }

    // Also update raw local tables for relational completeness
    const mfg = manufacturers.find(m => m.Manufacturer_Name === newRecord.Manufacturer);
    const mfgId = mfg ? mfg.Manufacturer_ID : 'MFG001';

    const newModelId = `MOD_${Date.now().toString().slice(-4)}`;
    const newVariantId = newRecord.Variant_ID || `VAR_${Date.now().toString().slice(-4)}`;

    const newModel: VehicleModel = {
      Model_ID: newModelId,
      Manufacturer_ID: mfgId,
      Category: newRecord.Category || 'Passenger Vehicle',
      Model_Name: newRecord.Model,
      Launch_Date: new Date().toISOString().slice(0, 10),
      Discontinued_Date: 'N/A',
      Body_Type: newRecord.Body_Type,
      Official_Model_URL: newRecord.Official_Model_URL
    };

    const newVariant: Variant = {
      Variant_ID: newVariantId,
      Model_ID: newModelId,
      Variant_Name: newRecord.Variant,
      Fuel: newRecord.Fuel_Type,
      Transmission: newRecord.Transmission,
      Drive: newRecord.Drive_Type,
      Seats: newRecord.Seating,
      Engine: newRecord.Engine_CC,
      Battery: newRecord.Battery_Capacity_kWh,
      Status: newRecord.Status,
      Source: newRecord.Source
    };

    const newSpec: Specification = {
      Variant_ID: newVariantId,
      Power_PS: newRecord.Power_PS || 'N/A',
      Torque_Nm: newRecord.Torque_Nm || 'N/A',
      Fuel_Tank_L: '45',
      Kerb_Weight_kg: 1250,
      Ground_Clearance_mm: Number(newRecord.Ground_Clearance_mm) || 180,
      Tyres: '205/60 R16'
    };

    setModels(prev => [...prev, newModel]);
    setVariants(prev => [...prev, newVariant]);
    setSpecifications(prev => [...prev, newSpec]);
  };

  // Toggle selection for side-by-side comparison
  const handleSelectVariantForComparison = (record: FlatVehicleRecord) => {
    const id = record.Variant_ID || `${record.Manufacturer}-${record.Model}-${record.Variant}`;
    if (selectedVariantIdsForComp.includes(id)) {
      setSelectedVariantIdsForComp(prev => prev.filter(item => item !== id));
    } else {
      if (selectedVariantIdsForComp.length >= 4) {
        alert('You can compare up to 4 variants at a time.');
        return;
      }
      setSelectedVariantIdsForComp(prev => [...prev, id]);
    }
  };

  const handleRemoveFromComp = (id: string) => {
    setSelectedVariantIdsForComp(prev => prev.filter(item => item !== id));
  };

  const handleClearAllComp = () => {
    setSelectedVariantIdsForComp([]);
  };

  const handleFilterByFuel = (fuel: string) => {
    setInitialFuelFilter(fuel);
    setActiveTab('master_tables');
  };

  const handleFilterByBody = (body: string) => {
    setInitialBodyFilter(body);
    setActiveTab('master_tables');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased flex flex-col selection:bg-blue-600 selection:text-white">
      
      {/* Header Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onOpenAddModal={handleProtectedOpenAddModal}
        oemCount={manufacturers.length}
        modelCount={models.length}
        variantCount={allFlatRecords.length}
        isAdminAuthenticated={isAdminAuthenticated}
        onOpenAdminAuthModal={() => setIsAdminModalOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">
        {backendNotice && (
          <div className="bg-amber-950/70 border border-amber-500/40 rounded-2xl p-4 text-amber-100 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-300 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold">
                    Live API sync is unavailable right now.
                  </p>
                  <p className="text-xs text-amber-100/90">
                    {backendNotice}
                  </p>
                  {lastFetchTime && isLiveConnected && (
                    <p className="text-[11px] text-amber-200/80">
                      Last successful refresh: {lastFetchTime.toLocaleString('en-IN')}
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={() => { void fetchLiveData(); }}
                disabled={isFetchingData}
                className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-bold px-3.5 py-2 rounded-xl transition"
              >
                <RefreshCw className={`w-4 h-4 ${isFetchingData ? 'animate-spin' : ''}`} />
                <span>{isFetchingData ? 'Retrying...' : 'Retry API'}</span>
              </button>
            </div>
          </div>
        )}
        
        {/* PUBLIC FRONT-END TAB 1: Public Valuation Query */}
        {activeTab === 'public_query' && (
          <PublicValuationQuery records={allFlatRecords} onRefreshFromDb={fetchLiveData} />
        )}

        {/* PUBLIC FRONT-END TAB 2: Automated Research Engine (CarWale Scraper & API) */}
        {activeTab === 'research_engine' && (
          <ResearchEngine
            onIngestRecord={async (rec) => {
              await handleAddRecord(rec);
              await fetchLiveData();
            }}
            onRefreshFromDb={fetchLiveData}
            existingRecordsCount={allFlatRecords.length}
            isAdminAuthenticated={isAdminAuthenticated}
            onOpenAdminAuthModal={() => setIsAdminModalOpen(true)}
          />
        )}

        {/* PUBLIC FRONT-END TAB 3: Intelligence Analysis */}
        {activeTab === 'river_concoction' && (
          <RiverConcoctionEngine
            records={allFlatRecords}
            isAdminAuthenticated={isAdminAuthenticated}
            onOpenAdminAuthModal={() => setIsAdminModalOpen(true)}
          />
        )}

        {/* ADMIN HIDDEN SCREEN (Clubbing administrative & master database tools) */}
        {activeTab !== 'public_query' && activeTab !== 'river_concoction' && activeTab !== 'research_engine' && (
          <div className="space-y-6">
            {!isAdminAuthenticated ? (
              /* Admin Security Protected Lock Card */
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 sm:p-12 text-center space-y-5 max-w-lg mx-auto my-12 shadow-2xl relative overflow-hidden">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center mx-auto shadow-xl shadow-amber-500/20">
                  <Lock className="w-8 h-8 text-slate-950" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-white">Admin Hidden Screen Locked</h2>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
                    Access to canonical database registries, assembly masters, relational schemas, variant comparators, and research engines requires Security mPIN authentication.
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    onClick={() => setIsAdminModalOpen(true)}
                    className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs px-6 py-3 rounded-xl transition shadow-lg shadow-amber-500/20 flex items-center justify-center space-x-2 mx-auto"
                  >
                    <KeyRound className="w-4 h-4 text-slate-950" />
                    <span>Enter Security mPIN to Unlock</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Unlocked Admin Control Screen Wrapper */
              <div className="space-y-5">
                {/* Admin Control Banner & Sub-Navigation */}
                <div className="bg-slate-900 border border-purple-500/40 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
                  
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 relative z-10">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-600/30 border border-purple-400/40">
                        <Lock className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h2 className="text-base font-extrabold text-white">
                            Admin Hidden Control Screen
                          </h2>
                          <span className="bg-purple-950 text-purple-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-purple-500/40">
                            UNLOCKED ACCESS
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">
                          Master database override, canonical registry, schema editor, research & export tools
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2.5 w-full md:w-auto justify-end">
                      <button
                        onClick={handleProtectedOpenAddModal}
                        className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs px-3.5 py-2 rounded-xl font-bold transition shadow-md"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>+ Add Record</span>
                      </button>

                      <button
                        onClick={() => {
                          handleAdminLogout();
                          setActiveTab('public_query');
                        }}
                        className="flex items-center space-x-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/60 text-xs px-3.5 py-2 rounded-xl font-bold transition"
                      >
                        <Lock className="w-3.5 h-3.5 text-rose-400" />
                        <span>Lock & Exit Admin</span>
                      </button>
                    </div>
                  </div>

                  {/* Admin Sub-Navigation Tabs Bar */}
                  <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 pt-2 border-t border-slate-800/90 no-scrollbar snap-x">
                    <button
                      onClick={() => setActiveTab('canonical_registry')}
                      className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap border ${
                        activeTab === 'canonical_registry'
                          ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-600/30'
                          : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 text-purple-300" />
                      <span>Canonical Identity Registry</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('assembly_master')}
                      className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap border ${
                        activeTab === 'assembly_master'
                          ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-600/30'
                          : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <Layers className="w-4 h-4 text-indigo-300" />
                      <span>Assembly Master & RecoV</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('master_tables')}
                      className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap border ${
                        activeTab === 'master_tables'
                          ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                          : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <Layers className="w-4 h-4 text-slate-400" />
                      <span>Master Tables & Flat CSV</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('relational_schema')}
                      className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap border ${
                        activeTab === 'relational_schema'
                          ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                          : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <GitFork className="w-4 h-4 text-slate-400" />
                      <span>Relational Schema</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('comparator')}
                      className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap border ${
                        activeTab === 'comparator'
                          ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                          : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <Scale className="w-4 h-4 text-slate-400" />
                      <span>Variant Comparator</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('research_engine')}
                      className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap border ${
                        activeTab === 'research_engine'
                          ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                          : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <BrainCircuit className="w-4 h-4 text-blue-400" />
                      <span>Automated Research Engine</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('deliverables')}
                      className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap border ${
                        activeTab === 'deliverables'
                          ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                          : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <FileText className="w-4 h-4 text-slate-400" />
                      <span>Deliverables & Export</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('analytics')}
                      className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap border ${
                        activeTab === 'analytics'
                          ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                          : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Intelligence Analytics</span>
                    </button>
                  </div>
                </div>

                {/* Admin Module Content */}
                <div>
                  {activeTab === 'canonical_registry' && (
                    <CanonicalIdentityRegistry flatRecords={allFlatRecords} />
                  )}

                  {activeTab === 'assembly_master' && (
                    <AssemblyMasterViewer flatRecords={allFlatRecords} />
                  )}

                  {activeTab === 'master_tables' && (
                    <MasterTableViewer
                      manufacturers={manufacturers}
                      models={models}
                      variants={variants}
                      specifications={specifications}
                      images={images}
                      flatRecords={allFlatRecords}
                      searchQuery={searchQuery}
                      onSelectVariantForComparison={handleSelectVariantForComparison}
                      selectedVariantIdsForComp={selectedVariantIdsForComp}
                      onViewDetail={(record) => setDetailRecord(record)}
                      initialFuelFilter={initialFuelFilter}
                      initialBodyFilter={initialBodyFilter}
                    />
                  )}

                  {activeTab === 'relational_schema' && (
                    <RelationalSchema
                      manufacturers={manufacturers}
                      models={models}
                      variants={variants}
                      specifications={specifications}
                      images={images}
                    />
                  )}

                  {activeTab === 'comparator' && (
                    <VariantComparator
                      records={allFlatRecords}
                      specifications={specifications}
                      selectedVariantIds={selectedVariantIdsForComp}
                      onRemoveFromComp={handleRemoveFromComp}
                      onClearAll={handleClearAllComp}
                      onSelectVariant={handleSelectVariantForComparison}
                    />
                  )}

                  {activeTab === 'deliverables' && (
                    <DeliverablesManager
                      records={allFlatRecords}
                      manufacturers={manufacturers}
                      modelsCount={models.length}
                    />
                  )}

                  {activeTab === 'analytics' && (
                    <StatsDashboard
                      records={allFlatRecords}
                      manufacturers={manufacturers}
                      onFilterByFuel={handleFilterByFuel}
                      onFilterByBody={handleFilterByBody}
                    />
                  )}

                  {activeTab === 'research_engine' && (
                    <ResearchEngine
                      onIngestRecord={async (rec) => {
                        await handleAddRecord(rec);
                        await fetchLiveData();
                      }}
                      onRefreshFromDb={fetchLiveData}
                      existingRecordsCount={allFlatRecords.length}
                      isAdminAuthenticated={isAdminAuthenticated}
                      onOpenAdminAuthModal={() => setIsAdminModalOpen(true)}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-4 text-xs text-slate-400 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>ADWITIX Vehicle Intelligence • Universal Multi-Market Database</span>
          <span className="text-slate-500 font-mono">100% Official OEM Traceability</span>
        </div>
      </footer>

      {/* Admin Security Auth Modal */}
      <AdminAuthModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        isAdminAuthenticated={isAdminAuthenticated}
        onAuthenticate={handleAuthenticateAdmin}
        onLogout={handleAdminLogout}
      />

      {/* Add Record Modal */}
      <AddRecordModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        manufacturers={manufacturers}
        models={models}
        onAddRecord={handleAddRecord}
      />

      {/* Detail Modal */}
      <DetailModal
        record={detailRecord}
        onClose={() => setDetailRecord(null)}
        specifications={specifications}
        images={images}
      />
    </div>
  );
}
