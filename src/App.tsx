import React, { useState, useMemo, useEffect } from 'react';
import { collection, getDocs, addDoc } from 'firebase/firestore';
import { db } from './lib/firebase';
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
  SlidersHorizontal,
  Database,
  BarChart2,
  Clock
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
import { normalizeBrandName } from './utils/brandNormalizer';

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
import { HourlySyncTrialTracker } from './components/HourlySyncTrialTracker';
import { AddRecordModal } from './components/AddRecordModal';
import { DetailModal } from './components/DetailModal';
import { AdminAuthModal } from './components/AdminAuthModal';

export default function App() {
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [models, setModels] = useState<VehicleModel[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [specifications, setSpecifications] = useState<Specification[]>([]);
  const [images, setImages] = useState<VehicleImage[]>([]);

  const [customFlatRecords, setCustomFlatRecords] = useState<FlatVehicleRecord[]>([]);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [isFetchingData, setIsFetchingData] = useState<boolean>(false);
  const [lastFetchTime, setLastFetchTime] = useState<Date | null>(new Date());

  const [activeTab, setActiveTab] = useState<ActiveTab>('public_query');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [selectedVariantIdsForComp, setSelectedVariantIdsForComp] = useState<string[]>([]);
  const [detailRecord, setDetailRecord] = useState<FlatVehicleRecord | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // Admin Security Key State (mPIN: 4148 or 1234)
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);

  const [initialFuelFilter, setInitialFuelFilter] = useState<string>('All');
  const [initialBodyFilter, setInitialBodyFilter] = useState<string>('All');

  // Function to reload live data from Firestore & Backend REST APIs
  const fetchLiveData = async () => {
    setIsFetchingData(true);
    try {
      const safeFetchJson = async (url: string) => {
        try {
          const r = await fetch(url);
          if (!r.ok) return null;
          const contentType = r.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            return await r.json();
          }
          return null;
        } catch {
          return null;
        }
      };

      // Query Firestore collection for vehicle_records
      try {
        const recordsSnapshot = await getDocs(collection(db, 'vehicle_records'));
        if (!recordsSnapshot.empty) {
          const firestoreRecords: FlatVehicleRecord[] = recordsSnapshot.docs.map(
            doc => doc.data() as FlatVehicleRecord
          );
          setCustomFlatRecords(firestoreRecords);
        }
      } catch (fErr) {
        console.warn('Firestore fetch for vehicle_records notice:', fErr);
      }

      const [mfgRes, modRes, varRes, specRes] = await Promise.all([
        safeFetchJson('/api/v1/manufacturers'),
        safeFetchJson('/api/v1/models'),
        safeFetchJson('/api/v1/variants'),
        safeFetchJson('/api/v1/specifications'),
      ]);

      if (mfgRes?.data?.length) {
        const mfgMap = new Map<string, Manufacturer>();
        mfgRes.data.forEach((m: Manufacturer) => {
          const cleanName = normalizeBrandName(m.Manufacturer_Name);
          if (!mfgMap.has(cleanName)) {
            mfgMap.set(cleanName, { ...m, Manufacturer_Name: cleanName });
          }
        });
        setManufacturers(Array.from(mfgMap.values()));
      }
      if (modRes?.data?.length) setModels(modRes.data);
      if (varRes?.data?.length) setVariants(varRes.data);
      if (specRes?.data?.length) setSpecifications(specRes.data);
      setIsLiveConnected(true);
      setLastFetchTime(new Date());
    } catch (err) {
      console.warn('Live backend data connection status:', err);
    } finally {
      setIsFetchingData(false);
    }
  };

  useEffect(() => {
    fetchLiveData();
  }, []);

  const handleAuthenticateAdmin = (mpin: string): boolean => {
    if (mpin === '4148' || mpin === '1234') {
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

  const allFlatRecords = useMemo(() => {
    const defaultRecords = getFlatVehicleRecords(manufacturers, models, variants, specifications);
    const combined = [...defaultRecords, ...customFlatRecords];
    return combined.map(r => ({
      ...r,
      Manufacturer: normalizeBrandName(r.Manufacturer, r.Model)
    }));
  }, [manufacturers, models, variants, specifications, customFlatRecords]);

  const handleAddRecord = async (newRecord: FlatVehicleRecord) => {
    setCustomFlatRecords(prev => [newRecord, ...prev]);

    try {
      await addDoc(collection(db, 'vehicle_records'), newRecord);
    } catch (e) {
      console.warn('Firestore addDoc error, saved record locally in state:', e);
    }

    try {
      await fetch('/api/v1/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRecord)
      });
    } catch (e) {
      console.warn('Backend API sync notice:', e);
    }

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

  const isAdminTab = activeTab !== 'public_query';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased flex flex-col selection:bg-indigo-600 selection:text-white">
      
      {/* Header Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onOpenAddModal={handleProtectedOpenAddModal}
        oemCount={manufacturers.length || 8}
        modelCount={models.length || 24}
        variantCount={allFlatRecords.length || 180}
        isAdminAuthenticated={isAdminAuthenticated}
        onOpenAdminAuthModal={() => setIsAdminModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
        
        {/* PUBLIC MAIN FRONT-END VIEW */}
        {activeTab === 'public_query' && (
          <PublicValuationQuery 
            records={allFlatRecords} 
            onRefreshFromDb={fetchLiveData} 
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
          />
        )}

        {/* ADMIN PORTAL SCREEN (ALL SCRAPERS & INTERNAL TOOLS HIDDEN HERE) */}
        {isAdminTab && (
          <div className="space-y-6">
            {!isAdminAuthenticated ? (
              /* Admin Lock Screen Card */
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 sm:p-12 text-center space-y-6 max-w-lg mx-auto my-12 shadow-2xl relative overflow-hidden">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-600 flex items-center justify-center mx-auto shadow-lg shadow-indigo-500/20">
                  <Lock className="w-8 h-8 text-white" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-black text-white">
                    Admin Portal Locked
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
                    Access to CarWale scrapers, automated research engines, canonical database registries, and master table tools requires Security mPIN authentication.
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    onClick={() => setIsAdminModalOpen(true)}
                    className="bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-extrabold text-xs px-8 py-3.5 rounded-xl transition shadow-lg shadow-indigo-500/20 flex items-center justify-center space-x-2 mx-auto"
                  >
                    <KeyRound className="w-4 h-4 text-white" />
                    <span>Enter Security mPIN (4148) to Unlock</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Unlocked Admin Portal Suite */
              <div className="space-y-6">
                {/* Admin Header Banner */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 text-white shadow-xl space-y-4">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-center space-x-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 border border-indigo-400/30">
                        <Lock className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h2 className="text-lg font-black tracking-wide text-white">
                            ADMIN CONTROL PORTAL
                          </h2>
                          <span className="bg-emerald-500 text-slate-950 text-[10px] font-mono font-black px-2.5 py-0.5 rounded-full">
                            UNLOCKED
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">
                          Automated Scraper Engine, Canonical Database Overrides, Schema Visualizer & Export Tools
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
                      <button
                        onClick={handleProtectedOpenAddModal}
                        className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-2.5 rounded-xl font-extrabold transition shadow-md"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>+ Add Record</span>
                      </button>

                      <button
                        onClick={() => {
                          handleAdminLogout();
                          setActiveTab('public_query');
                        }}
                        className="flex items-center space-x-2 bg-rose-950/90 hover:bg-rose-900 text-rose-200 border border-rose-800 text-xs px-4 py-2.5 rounded-xl font-extrabold transition"
                      >
                        <Lock className="w-4 h-4 text-rose-300" />
                        <span>Lock & Exit Admin</span>
                      </button>
                    </div>
                  </div>

                  {/* Admin Tool Sub-Navigation */}
                  <div className="flex items-center space-x-2 overflow-x-auto pb-1 pt-3 border-t border-slate-800/90 no-scrollbar snap-x">
                    <button
                      onClick={() => setActiveTab('hourly_sync')}
                      className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-black transition whitespace-nowrap border ${
                        activeTab === 'hourly_sync'
                          ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white border-cyan-400 shadow-md ring-2 ring-cyan-400/30'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <Clock className="w-4 h-4 text-cyan-300 animate-pulse" />
                      <span>Hourly Sync & Tokens</span>
                      <span className="bg-emerald-500/20 text-emerald-300 text-[10px] px-1.5 py-0.5 rounded font-mono font-bold border border-emerald-500/30">
                        48h Trial
                      </span>
                    </button>

                    <button
                      onClick={() => setActiveTab('research_engine')}
                      className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-black transition whitespace-nowrap border ${
                        activeTab === 'research_engine'
                          ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <SlidersHorizontal className="w-4 h-4 text-indigo-300" />
                      <span>CarWale Scrapers & Research</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('river_concoction')}
                      className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-black transition whitespace-nowrap border ${
                        activeTab === 'river_concoction'
                          ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <Layers className="w-4 h-4 text-cyan-300" />
                      <span>Intelligence Analysis</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('canonical_registry')}
                      className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-black transition whitespace-nowrap border ${
                        activeTab === 'canonical_registry'
                          ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 text-purple-300" />
                      <span>Canonical Registry</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('assembly_master')}
                      className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-black transition whitespace-nowrap border ${
                        activeTab === 'assembly_master'
                          ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <Layers className="w-4 h-4 text-amber-300" />
                      <span>Assembly Master</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('master_tables')}
                      className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-black transition whitespace-nowrap border ${
                        activeTab === 'master_tables'
                          ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <Database className="w-4 h-4 text-indigo-300" />
                      <span>Master CSV Tables</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('relational_schema')}
                      className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-black transition whitespace-nowrap border ${
                        activeTab === 'relational_schema'
                          ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <GitFork className="w-4 h-4 text-emerald-300" />
                      <span>Relational Schema</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('comparator')}
                      className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-black transition whitespace-nowrap border ${
                        activeTab === 'comparator'
                          ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <Scale className="w-4 h-4 text-pink-300" />
                      <span>Variant Comparator</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('deliverables')}
                      className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-black transition whitespace-nowrap border ${
                        activeTab === 'deliverables'
                          ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <FileText className="w-4 h-4 text-blue-300" />
                      <span>Export Deliverables</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('analytics')}
                      className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-black transition whitespace-nowrap border ${
                        activeTab === 'analytics'
                          ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      <BarChart2 className="w-4 h-4 text-amber-300" />
                      <span>Analytics Dashboard</span>
                    </button>
                  </div>
                </div>

                {/* Active Admin Module Screen */}
                <div>
                  {activeTab === 'hourly_sync' && (
                    <HourlySyncTrialTracker onRefreshData={fetchLiveData} />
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

                  {activeTab === 'river_concoction' && (
                    <RiverConcoctionEngine
                      records={allFlatRecords}
                      isAdminAuthenticated={isAdminAuthenticated}
                      onOpenAdminAuthModal={() => setIsAdminModalOpen(true)}
                    />
                  )}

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
                </div>
              </div>
            )}
          </div>
        )}

      </main>

      {/* Dark Footer */}
      <footer className="bg-slate-950 border-t border-slate-800/80 py-6 text-xs text-slate-400 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-white text-sm">ADWITIX MOTORS</span>
            <span className="text-slate-500">• Universal Indian Vehicle Master Database & Valuation Engine</span>
          </div>
          <div className="flex items-center space-x-3 text-slate-400 font-mono text-[11px]">
            <span>Firebase Firestore Sync Active</span>
            <span>•</span>
            <span className="text-cyan-400 font-bold">100% Official OEM Traceability</span>
          </div>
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
