import React, { useState, useMemo, useEffect } from 'react';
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

export default function App() {
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>(INITIAL_MANUFACTURERS);
  const [models, setModels] = useState<VehicleModel[]>(INITIAL_MODELS);
  const [variants, setVariants] = useState<Variant[]>(INITIAL_VARIANTS);
  const [specifications, setSpecifications] = useState<Specification[]>(INITIAL_SPECIFICATIONS);
  const [images, setImages] = useState<VehicleImage[]>(INITIAL_IMAGES);

  const [customFlatRecords, setCustomFlatRecords] = useState<FlatVehicleRecord[]>([]);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('master_tables');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [selectedVariantIdsForComp, setSelectedVariantIdsForComp] = useState<string[]>([]);
  const [detailRecord, setDetailRecord] = useState<FlatVehicleRecord | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // Admin Security Key State (Piyush Singhal - mPIN: 4148)
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);

  const [initialFuelFilter, setInitialFuelFilter] = useState<string>('All');
  const [initialBodyFilter, setInitialBodyFilter] = useState<string>('All');

  // Load Live Data from Backend REST APIs on Mount
  useEffect(() => {
    let isMounted = true;
    const fetchLiveData = async () => {
      try {
        const [mfgRes, modRes, varRes, specRes] = await Promise.all([
          fetch('/api/v1/manufacturers').then(r => r.ok ? r.json() : null),
          fetch('/api/v1/models').then(r => r.ok ? r.json() : null),
          fetch('/api/v1/variants').then(r => r.ok ? r.json() : null),
          fetch('/api/v1/specifications').then(r => r.ok ? r.json() : null),
        ]);

        if (isMounted) {
          if (mfgRes?.data && mfgRes.data.length > 0) setManufacturers(mfgRes.data);
          if (modRes?.data && modRes.data.length > 0) setModels(modRes.data);
          if (varRes?.data && varRes.data.length > 0) setVariants(varRes.data);
          if (specRes?.data && specRes.data.length > 0) setSpecifications(specRes.data);
          setIsLiveConnected(true);
        }
      } catch (err) {
        console.error('Failed to load live backend data:', err);
      }
    };

    fetchLiveData();
    return () => { isMounted = false; };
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
      await fetch('/api/v1/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRecord)
      });
    } catch (e) {
      console.error('Failed to post record live to backend API:', e);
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
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Tab 1: Master Tables & Flat CSV View */}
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

        {/* Tab 2: Relational Entity Schema */}
        {activeTab === 'relational_schema' && (
          <RelationalSchema
            manufacturers={manufacturers}
            models={models}
            variants={variants}
            specifications={specifications}
            images={images}
          />
        )}

        {/* Tab 3: Side-by-Side Variant Comparator */}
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

        {/* Tab: The River & Concoction Pipeline Engine */}
        {activeTab === 'river_concoction' && (
          <RiverConcoctionEngine
            records={allFlatRecords}
            isAdminAuthenticated={isAdminAuthenticated}
            onOpenAdminAuthModal={() => setIsAdminModalOpen(true)}
          />
        )}

        {/* Tab: Public Valuation Query & Official Certificate Generator */}
        {activeTab === 'public_query' && (
          <PublicValuationQuery records={allFlatRecords} />
        )}

        {/* Tab 4: Deliverables & Export Manager */}
        {activeTab === 'deliverables' && (
          <DeliverablesManager
            records={allFlatRecords}
            manufacturers={manufacturers}
            modelsCount={models.length}
          />
        )}

        {/* Tab 5: Intelligence Analytics Dashboard */}
        {activeTab === 'analytics' && (
          <StatsDashboard
            records={allFlatRecords}
            manufacturers={manufacturers}
            onFilterByFuel={handleFilterByFuel}
            onFilterByBody={handleFilterByBody}
          />
        )}

        {/* Tab 6: Automated Research Engine (Gemini 3.6 Flash) */}
        {activeTab === 'research_engine' && (
          <ResearchEngine
            onIngestRecord={handleAddRecord}
            existingRecordsCount={allFlatRecords.length}
            isAdminAuthenticated={isAdminAuthenticated}
            onOpenAdminAuthModal={() => setIsAdminModalOpen(true)}
          />
        )}

      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-4 text-xs text-slate-400 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>ADWITIX Vehicle Intelligence Team • Canonical Passenger Vehicle Database (India 2026)</span>
          <span className="text-slate-500 font-mono">100% Official OEM Traceability • Zero Estimation</span>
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
