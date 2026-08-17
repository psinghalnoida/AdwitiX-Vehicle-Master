import React, { useState, useMemo } from 'react';
import { useMarket } from '../context/MarketContext';
import { normalizeBrandName } from '../utils/brandNormalizer';
import { formatPriceLakhsOrCrores } from '../utils/priceNormalizer';
import {
  Manufacturer,
  VehicleModel,
  Variant,
  Specification,
  VehicleImage,
  FlatVehicleRecord,
  BodyType,
  FuelType,
  TransmissionType,
  DriveType
} from '../types';
import {
  Table,
  Filter,
  Download,
  ExternalLink,
  Info,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  AlertCircle,
  Scale,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Layers,
  Building2,
  Car,
  Sliders,
  SlidersHorizontal,
  Image as ImageIcon
} from 'lucide-react';

interface MasterTableViewerProps {
  manufacturers: Manufacturer[];
  models: VehicleModel[];
  variants: Variant[];
  specifications: Specification[];
  images: VehicleImage[];
  flatRecords: FlatVehicleRecord[];
  searchQuery: string;
  onSelectVariantForComparison: (record: FlatVehicleRecord) => void;
  selectedVariantIdsForComp: string[];
  onViewDetail: (record: FlatVehicleRecord) => void;
  initialFuelFilter?: string;
  initialBodyFilter?: string;
}

type ViewMode = 'flat_master' | 't1_manufacturer' | 't2_model' | 't3_variant' | 't4_specifications' | 't5_images';

export const MasterTableViewer: React.FC<MasterTableViewerProps> = ({
  manufacturers,
  models,
  variants,
  specifications,
  images,
  flatRecords,
  searchQuery,
  onSelectVariantForComparison,
  selectedVariantIdsForComp,
  onViewDetail,
  initialFuelFilter,
  initialBodyFilter
}) => {
  const { activeMarket, isRecordInActiveMarket, isStrictMarketFilter, setIsStrictMarketFilter } = useMarket();
  const [viewMode, setViewMode] = useState<ViewMode>('flat_master');

  // Filter states
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedMfg, setSelectedMfg] = useState<string>('All');
  const [selectedBody, setSelectedBody] = useState<string>(initialBodyFilter || 'All');
  const [selectedFuel, setSelectedFuel] = useState<string>(initialFuelFilter || 'All');
  const [selectedTrans, setSelectedTrans] = useState<string>('All');
  const [selectedDrive, setSelectedDrive] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [selectedConfidence, setSelectedConfidence] = useState<string>('All');

  // Sorting state
  const [sortField, setSortField] = useState<string>('Manufacturer');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Filtered Flat Records
  const filteredFlatRecords = useMemo(() => {
    return flatRecords.filter(r => {
      // Market Context Filtering
      if (isStrictMarketFilter && !isRecordInActiveMarket(r)) {
        return false;
      }

      // Global Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesToken = (val: string | undefined | null): boolean => {
          if (!val || !q) return false;
          const f = val.toLowerCase().trim();
          if (f === q || f.startsWith(q)) return true;
          if (q.includes(' ') && f.includes(q)) return true;
          const words = f.split(/[^a-z0-9]+/);
          return words.some(w => w.startsWith(q));
        };

        const matchesQuery =
          matchesToken(r.Manufacturer) ||
          matchesToken(r.Model) ||
          matchesToken(r.Variant) ||
          matchesToken(r.Category) ||
          matchesToken(r.Fuel_Type) ||
          matchesToken(r.Body_Type) ||
          matchesToken(r.Transmission) ||
          matchesToken(r.Drive_Type) ||
          matchesToken(r.Source_Confidence) ||
          matchesToken(r.Source);
        if (!matchesQuery) return false;
      }

      if (selectedCategory !== 'All' && r.Category !== selectedCategory) return false;
      if (selectedMfg !== 'All' && normalizeBrandName(r.Manufacturer) !== normalizeBrandName(selectedMfg)) return false;
      if (selectedBody !== 'All' && r.Body_Type !== selectedBody) return false;
      if (selectedFuel !== 'All' && r.Fuel_Type !== selectedFuel) return false;
      if (selectedTrans !== 'All' && r.Transmission !== selectedTrans) return false;
      if (selectedDrive !== 'All' && r.Drive_Type !== selectedDrive) return false;
      if (selectedStatus !== 'All') {
        const sLower = (r.Status || '').toLowerCase();
        if (selectedStatus === 'Current' && !sLower.includes('current') && !sLower.includes('active')) return false;
        if (selectedStatus === 'Obsolete' && !sLower.includes('obsolete') && !sLower.includes('discontinued') && !sLower.includes('legacy')) return false;
        if (selectedStatus !== 'Current' && selectedStatus !== 'Obsolete' && r.Status !== selectedStatus) return false;
      }
      if (selectedConfidence !== 'All') {
        const conf = r.Source_Confidence || 'OEM_OFFICIAL';
        if (selectedConfidence === 'OEM_OFFICIAL' && conf !== 'OEM_OFFICIAL') return false;
        if (selectedConfidence === 'THIRD_PARTY_SCRAPER' && conf !== 'THIRD_PARTY_SCRAPER') return false;
      }

      return true;
    }).sort((a, b) => {
      const fieldA = String((a as any)[sortField] || '').toLowerCase();
      const fieldB = String((b as any)[sortField] || '').toLowerCase();
      if (fieldA < fieldB) return sortDir === 'asc' ? -1 : 1;
      if (fieldA > fieldB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [flatRecords, searchQuery, selectedCategory, selectedMfg, selectedBody, selectedFuel, selectedTrans, selectedDrive, selectedStatus, selectedConfidence, sortField, sortDir, isStrictMarketFilter, activeMarket, isRecordInActiveMarket]);

  const uniqueManufacturers = useMemo(() => {
    const set = new Set<string>();
    flatRecords.forEach(r => {
      if (r.Manufacturer) {
        set.add(normalizeBrandName(r.Manufacturer));
      }
    });
    return Array.from(set).filter(Boolean).sort();
  }, [flatRecords]);

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedMfg('All');
    setSelectedBody('All');
    setSelectedFuel('All');
    setSelectedTrans('All');
    setSelectedDrive('All');
    setSelectedStatus('All');
    setSelectedConfidence('All');
  };

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  // Export Filtered CSV
  const downloadFilteredCSV = () => {
    const headers = [
      'Manufacturer',
      'Model',
      'Variant',
      'Body_Type',
      'Fuel_Type',
      'Engine_CC',
      'Battery_Capacity_kWh',
      'Transmission',
      'Drive_Type',
      'Seating',
      'Status',
      'Official_Model_URL',
      'Source'
    ];
    const rows = [headers.join(',')];
    filteredFlatRecords.forEach(r => {
      rows.push([
        `"${r.Manufacturer}"`,
        `"${r.Model}"`,
        `"${r.Variant}"`,
        `"${r.Body_Type}"`,
        `"${r.Fuel_Type}"`,
        `"${r.Engine_CC}"`,
        `"${r.Battery_Capacity_kWh}"`,
        `"${r.Transmission}"`,
        `"${r.Drive_Type}"`,
        r.Seating,
        `"${r.Status}"`,
        `"${r.Official_Model_URL}"`,
        `"${r.Source}"`
      ].join(','));
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vehicle_master_filtered_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      
      {/* Table Selector Sub-Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-1.5 overflow-x-auto w-full md:w-auto no-scrollbar pb-1 md:pb-0">
          <button
            onClick={() => setViewMode('flat_master')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              viewMode === 'flat_master'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
            id="btn-flat-master"
          >
            <Layers className="w-4 h-4" />
            <span>Canonical Master (CSV View)</span>
            <span className="ml-1 bg-slate-950/60 px-2 py-0.5 rounded-full text-[10px]">{filteredFlatRecords.length}</span>
          </button>

          <button
            onClick={() => setViewMode('t1_manufacturer')}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
              viewMode === 't1_manufacturer'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>1. Manufacturer</span>
          </button>

          <button
            onClick={() => setViewMode('t2_model')}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
              viewMode === 't2_model'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>2. Model</span>
          </button>

          <button
            onClick={() => setViewMode('t3_variant')}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
              viewMode === 't3_variant'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>3. Variant</span>
          </button>

          <button
            onClick={() => setViewMode('t4_specifications')}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
              viewMode === 't4_specifications'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>4. Specifications</span>
          </button>

          <button
            onClick={() => setViewMode('t5_images')}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
              viewMode === 't5_images'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>5. Images</span>
          </button>
        </div>

        {viewMode === 'flat_master' && (
          <button
            onClick={downloadFilteredCSV}
            className="w-full md:w-auto flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-4 py-2 rounded-xl font-semibold transition shadow-lg shadow-emerald-600/20"
            id="export-filtered-csv"
          >
            <Download className="w-4 h-4" />
            <span>Export Filtered CSV ({filteredFlatRecords.length})</span>
          </button>
        )}
      </div>

      {/* Global Market Context Banner */}
      <div className="bg-slate-900 border border-blue-500/30 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="text-2xl bg-slate-800 p-2 rounded-xl border border-slate-700/80">
            {activeMarket.flag}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-white uppercase tracking-wider">
                {activeMarket.name} Data Query Context
              </span>
              <span className="bg-blue-950 text-blue-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-800/80">
                {activeMarket.code}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Regulatory Standards: <span className="text-slate-300 font-medium">{activeMarket.homologationStandard}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
          <span className="text-xs text-slate-400 font-mono">
            Records: <strong className="text-blue-400">{filteredFlatRecords.length}</strong> / {flatRecords.length}
          </span>
          <button
            onClick={() => setIsStrictMarketFilter(!isStrictMarketFilter)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border flex items-center gap-1.5 ${
              isStrictMarketFilter
                ? 'bg-blue-600 text-white border-blue-400 shadow-md'
                : 'bg-slate-800 text-slate-300 hover:text-white border-slate-700'
            }`}
          >
            <span>{isStrictMarketFilter ? 'Strict Market Filter: ON' : 'Market Highlight: ON'}</span>
          </button>
        </div>
      </div>

      {/* Filter Controls Bar (Visible on Flat & Variant Views) */}
      {(viewMode === 'flat_master' || viewMode === 't3_variant') && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-blue-400" />
              <span>Multi-Parameter Automotive Filters</span>
            </div>
            {(selectedCategory !== 'All' || selectedMfg !== 'All' || selectedBody !== 'All' || selectedFuel !== 'All' || selectedTrans !== 'All' || selectedDrive !== 'All' || selectedStatus !== 'All') && (
              <button
                onClick={resetFilters}
                className="text-blue-400 hover:text-blue-300 flex items-center space-x-1 font-medium"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset All Filters</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
            {/* Sector / Category Filter */}
            <div>
              <label className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block mb-1">Vehicle Sector</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-slate-800 border border-blue-500/50 text-white font-bold text-xs rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="All">All Sectors (PV, CV, 2W)</option>
                <option value="Passenger Vehicle">Passenger Vehicles</option>
                <option value="Commercial Vehicle">Commercial Vehicles</option>
                <option value="Two-Wheeler">Two-Wheelers & Scooters</option>
              </select>
            </div>

            {/* Manufacturer Filter */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Manufacturer</label>
              <select
                value={selectedMfg}
                onChange={(e) => setSelectedMfg(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="All">All OEMs ({uniqueManufacturers.length})</option>
                {uniqueManufacturers.map(mfg => (
                  <option key={mfg} value={mfg}>
                    {mfg}
                  </option>
                ))}
              </select>
            </div>

            {/* Body Type Filter */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Body Style</label>
              <select
                value={selectedBody}
                onChange={(e) => setSelectedBody(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="All">All Styles</option>
                <optgroup label="Passenger Vehicles">
                  <option value="SUV">SUV</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="Sedan">Sedan</option>
                  <option value="MPV">MPV</option>
                  <option value="Crossover">Crossover</option>
                  <option value="SUV Coupé">SUV Coupé</option>
                  <option value="Pickup">Pickup</option>
                </optgroup>
                <optgroup label="Commercial Vehicles">
                  <option value="SCV (Small Commercial)">SCV (Small Commercial)</option>
                  <option value="LCV (Light Commercial)">LCV (Light Commercial)</option>
                  <option value="M&HCV Heavy Truck">M&HCV Heavy Truck</option>
                  <option value="Tipper / Dumper">Tipper / Dumper</option>
                  <option value="Bus & Mini Bus">Bus & Mini Bus</option>
                </optgroup>
                <optgroup label="Two-Wheelers">
                  <option value="Scooter">Scooter</option>
                  <option value="Electric Scooter">Electric Scooter</option>
                  <option value="Commuter Motorcycle">Commuter Motorcycle</option>
                  <option value="Cruiser Motorcycle">Cruiser Motorcycle</option>
                  <option value="Sports Motorcycle">Sports Motorcycle</option>
                  <option value="Adventure Tourer">Adventure Tourer</option>
                </optgroup>
              </select>
            </div>

            {/* Fuel Type Filter */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Fuel / Powertrain</label>
              <select
                value={selectedFuel}
                onChange={(e) => setSelectedFuel(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="All">All Powertrains</option>
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Electric">Electric (EV)</option>
                <option value="Hybrid">Strong Hybrid</option>
                <option value="CNG">CNG</option>
              </select>
            </div>

            {/* Transmission Filter */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Transmission</label>
              <select
                value={selectedTrans}
                onChange={(e) => setSelectedTrans(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="All">All Transmissions</option>
                <option value="Manual">Manual</option>
                <option value="Automatic">Automatic</option>
                <option value="AMT">AMT</option>
                <option value="DCT">DCT / DCA</option>
                <option value="e-CVT">e-CVT</option>
                <option value="Sequential 4-Speed">Sequential 4-Speed (2W)</option>
                <option value="Sequential 5-Speed">Sequential 5-Speed (2W)</option>
                <option value="Sequential 6-Speed">Sequential 6-Speed (2W)</option>
                <option value="Direct Drive">Direct Drive (EV)</option>
                <option value="Synchromesh 6-Speed">Synchromesh 6-Speed (CV)</option>
                <option value="Synchromesh 9-Speed">Synchromesh 9-Speed (CV)</option>
              </select>
            </div>

            {/* Drive Type Filter */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Drive Layout</label>
              <select
                value={selectedDrive}
                onChange={(e) => setSelectedDrive(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="All">All Layouts</option>
                <option value="FWD">FWD (Front-Wheel)</option>
                <option value="RWD">RWD (Rear-Wheel)</option>
                <option value="AWD">AWD (All-Wheel)</option>
                <option value="4WD">4WD (Four-Wheel)</option>
                <option value="2WD (Rear Chain)">2WD Rear Chain (2W)</option>
                <option value="2WD (Belt Drive)">2WD Belt Drive (2W)</option>
                <option value="4x2 Heavy">4x2 Commercial Heavy</option>
                <option value="6x4 Heavy">6x4 Heavy Commercial</option>
              </select>
            </div>

            {/* Status & Lifecycle Filter */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Lifecycle / Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="All">All Lifecycles</option>
                <option value="Current">🟢 Active Production Models</option>
                <option value="Obsolete">🔴 Obsolete / Discontinued (Frozen)</option>
              </select>
            </div>

            {/* Source Confidence Filter */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Source Confidence</label>
              <select
                value={selectedConfidence}
                onChange={(e) => setSelectedConfidence(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="All">All Sources</option>
                <option value="OEM_OFFICIAL">🛡️ OEM Official Traceable</option>
                <option value="THIRD_PARTY_SCRAPER">⚠️ Third-Party Scraper</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Primary Data Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        
        {/* VIEW 1: Flat Combined Master Table (vehicle_master.csv format) */}
        {viewMode === 'flat_master' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-bold uppercase tracking-wider select-none">
                  <th className="py-3 px-3 text-center w-10">Compare</th>
                  <th onClick={() => handleSort('Manufacturer')} className="py-3 px-4 cursor-pointer hover:text-white transition">
                    Manufacturer {sortField === 'Manufacturer' && (sortDir === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('Model')} className="py-3 px-4 cursor-pointer hover:text-white transition">
                    Model {sortField === 'Model' && (sortDir === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('Variant')} className="py-3 px-4 cursor-pointer hover:text-white transition">
                    Variant {sortField === 'Variant' && (sortDir === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('Category')} className="py-3 px-3 cursor-pointer hover:text-white transition">
                    Sector
                  </th>
                  <th onClick={() => handleSort('Body_Type')} className="py-3 px-3 cursor-pointer hover:text-white transition">
                    Body Type
                  </th>
                  <th onClick={() => handleSort('Fuel_Type')} className="py-3 px-3 cursor-pointer hover:text-white transition">
                    Fuel
                  </th>
                  <th onClick={() => handleSort('Ex_Showroom_Price_INR')} className="py-3 px-3 cursor-pointer hover:text-white transition text-right">
                    Ex-Showroom Price {sortField === 'Ex_Showroom_Price_INR' && (sortDir === 'asc' ? '↑' : '↓')}
                  </th>
                  <th className="py-3 px-3">Engine CC</th>
                  <th className="py-3 px-3">Battery kWh</th>
                  <th className="py-3 px-3">Transmission</th>
                  <th className="py-3 px-3">Drive</th>
                  <th className="py-3 px-3 text-center">Seats</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Confidence</th>
                  <th className="py-3 px-4">Official Source</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {filteredFlatRecords.length === 0 ? (
                  <tr>
                    <td colSpan={15} className="py-12 text-center text-slate-400">
                      No matching vehicle records found. Try adjusting your search query or filters.
                    </td>
                  </tr>
                ) : (
                  filteredFlatRecords.map((rec, idx) => {
                    const isSelectedComp = selectedVariantIdsForComp.includes(rec.Variant_ID || `${rec.Manufacturer}-${rec.Model}-${rec.Variant}`);
                    return (
                      <tr
                        key={idx}
                        className={`hover:bg-slate-800/80 transition ${isSelectedComp ? 'bg-blue-950/40' : idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-900/50'}`}
                      >
                        <td className="py-3 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelectedComp}
                            onChange={() => onSelectVariantForComparison(rec)}
                            className="rounded border-slate-700 text-blue-600 focus:ring-blue-500 bg-slate-800 cursor-pointer"
                            title="Add to Variant Comparator"
                          />
                        </td>
                        <td className="py-3 px-4 font-bold text-white whitespace-nowrap">{rec.Manufacturer}</td>
                        <td className="py-3 px-4 font-semibold text-blue-300 whitespace-nowrap">{rec.Model}</td>
                        <td className="py-3 px-4 font-medium text-slate-100 whitespace-nowrap">{rec.Variant}</td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            rec.Category === 'Commercial Vehicle' ? 'bg-amber-950 text-amber-400 border border-amber-800' :
                            rec.Category === 'Two-Wheeler' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' :
                            'bg-blue-950 text-blue-300 border border-blue-800'
                          }`}>
                            {rec.Category === 'Commercial Vehicle' ? 'CV' : rec.Category === 'Two-Wheeler' ? '2W' : 'PV'}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[11px]">
                            {rec.Body_Type}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                            rec.Fuel_Type === 'Electric' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' :
                            rec.Fuel_Type === 'Diesel' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                            rec.Fuel_Type === 'Hybrid' ? 'bg-purple-950 text-purple-300 border border-purple-800' :
                            'bg-slate-800 text-slate-200'
                          }`}>
                            {rec.Fuel_Type}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <span className="font-mono font-bold text-amber-300 bg-amber-950/50 border border-amber-800/40 px-2 py-0.5 rounded text-[11px]">
                            {formatPriceLakhsOrCrores(rec.Ex_Showroom_Price_INR)}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-300">{rec.Engine_CC}</td>
                        <td className="py-3 px-3 font-mono text-emerald-400 font-semibold">{rec.Battery_Capacity_kWh}</td>
                        <td className="py-3 px-3 text-slate-300">{rec.Transmission}</td>
                        <td className="py-3 px-3 text-slate-300 font-mono text-[11px]">{rec.Drive_Type}</td>
                        <td className="py-3 px-3 text-center font-bold text-slate-200">{rec.Seating}</td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {rec.Status === 'Current' ? (
                            <span className="text-emerald-400 text-[11px] font-semibold flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5" /> Current
                            </span>
                          ) : (
                            <span className="text-amber-400 text-[11px] font-semibold flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5" /> Pending
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                              rec.Source_Confidence === 'OEM_OFFICIAL' || !rec.Source_Confidence
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                : rec.Source_Confidence === 'THIRD_PARTY_SCRAPER'
                                ? 'bg-amber-950 text-amber-300 border border-amber-800'
                                : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}
                            title={rec.Source_Confidence === 'THIRD_PARTY_SCRAPER' ? 'Third-Party Web Scraper Data' : 'Verified 100% Official OEM Traceability'}
                          >
                            {rec.Source_Confidence === 'THIRD_PARTY_SCRAPER' ? (
                              <>
                                <AlertTriangle className="w-3 h-3 text-amber-400" />
                                <span>Scraper</span>
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                                <span>OEM Official</span>
                              </>
                            )}
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-xs truncate text-slate-400">
                          <a
                            href={rec.Official_Model_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium truncate"
                          >
                            <span>{rec.Source}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <button
                            onClick={() => onViewDetail(rec)}
                            className="bg-slate-800 hover:bg-slate-700 text-blue-400 px-2.5 py-1 rounded text-[11px] font-medium transition"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 2: Master Table 1 - Manufacturer */}
        {viewMode === 't1_manufacturer' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Manufacturer_ID</th>
                  <th className="py-3 px-4">Manufacturer_Name</th>
                  <th className="py-3 px-4">Website</th>
                  <th className="py-3 px-4">Country</th>
                  <th className="py-3 px-4 text-center">Active Models Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {manufacturers.map((m, idx) => (
                  <tr key={m.Manufacturer_ID} className={idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-900/50'}>
                    <td className="py-3 px-4 font-mono text-blue-400 font-semibold">{m.Manufacturer_ID}</td>
                    <td className="py-3 px-4 font-bold text-white">{m.Manufacturer_Name}</td>
                    <td className="py-3 px-4">
                      <a href={m.Website} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline flex items-center gap-1">
                        {m.Website}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{m.Country}</td>
                    <td className="py-3 px-4 text-center font-bold text-slate-200">{m.Active_Models_Count || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 3: Master Table 2 - Model */}
        {viewMode === 't2_model' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Model_ID</th>
                  <th className="py-3 px-4">Manufacturer_ID</th>
                  <th className="py-3 px-4">Model_Name</th>
                  <th className="py-3 px-4">Launch_Date</th>
                  <th className="py-3 px-4">Discontinued_Date</th>
                  <th className="py-3 px-4">Body_Type</th>
                  <th className="py-3 px-4">Official_Model_URL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {models.map((mod, idx) => (
                  <tr key={mod.Model_ID} className={idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-900/50'}>
                    <td className="py-3 px-4 font-mono text-emerald-400 font-semibold">{mod.Model_ID}</td>
                    <td className="py-3 px-4 font-mono text-blue-400">{mod.Manufacturer_ID}</td>
                    <td className="py-3 px-4 font-bold text-white">{mod.Model_Name}</td>
                    <td className="py-3 px-4 text-slate-300 font-mono">{mod.Launch_Date}</td>
                    <td className="py-3 px-4 text-slate-400 font-mono">{mod.Discontinued_Date}</td>
                    <td className="py-3 px-4"><span className="bg-slate-800 px-2 py-0.5 rounded text-[11px]">{mod.Body_Type}</span></td>
                    <td className="py-3 px-4">
                      <a href={mod.Official_Model_URL} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline flex items-center gap-1 truncate max-w-xs">
                        {mod.Official_Model_URL}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 4: Master Table 3 - Variant */}
        {viewMode === 't3_variant' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Variant_ID</th>
                  <th className="py-3 px-4">Model_ID</th>
                  <th className="py-3 px-4">Variant_Name</th>
                  <th className="py-3 px-3">Fuel</th>
                  <th className="py-3 px-3">Transmission</th>
                  <th className="py-3 px-3">Drive</th>
                  <th className="py-3 px-3 text-center">Seats</th>
                  <th className="py-3 px-3">Engine</th>
                  <th className="py-3 px-3">Battery</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {variants.map((v, idx) => (
                  <tr key={v.Variant_ID} className={idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-900/50'}>
                    <td className="py-3 px-4 font-mono text-purple-400 font-semibold">{v.Variant_ID}</td>
                    <td className="py-3 px-4 font-mono text-emerald-400">{v.Model_ID}</td>
                    <td className="py-3 px-4 font-bold text-white">{v.Variant_Name}</td>
                    <td className="py-3 px-3">{v.Fuel}</td>
                    <td className="py-3 px-3">{v.Transmission}</td>
                    <td className="py-3 px-3 font-mono">{v.Drive}</td>
                    <td className="py-3 px-3 text-center font-bold">{v.Seats}</td>
                    <td className="py-3 px-3 font-mono text-slate-300">{v.Engine}</td>
                    <td className="py-3 px-3 font-mono text-emerald-400 font-semibold">{v.Battery}</td>
                    <td className="py-3 px-3">{v.Status}</td>
                    <td className="py-3 px-4 text-slate-400">{v.Source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 5: Master Table 4 - Specifications */}
        {viewMode === 't4_specifications' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Variant_ID</th>
                  <th className="py-3 px-4 text-right">Power (PS)</th>
                  <th className="py-3 px-4 text-right">Torque (Nm)</th>
                  <th className="py-3 px-4 text-right">Fuel Tank (L)</th>
                  <th className="py-3 px-4 text-right">Kerb Weight (kg)</th>
                  <th className="py-3 px-4 text-right">Ground Clearance (mm)</th>
                  <th className="py-3 px-4">Tyres</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {specifications.map((s, idx) => (
                  <tr key={s.Variant_ID} className={idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-900/50'}>
                    <td className="py-3 px-4 font-mono text-purple-400 font-semibold">{s.Variant_ID}</td>
                    <td className="py-3 px-4 text-right font-bold text-blue-300">{s.Power_PS}</td>
                    <td className="py-3 px-4 text-right font-bold text-indigo-300">{s.Torque_Nm}</td>
                    <td className="py-3 px-4 text-right text-slate-300">{s.Fuel_Tank_L}</td>
                    <td className="py-3 px-4 text-right text-slate-300">{s.Kerb_Weight_kg}</td>
                    <td className="py-3 px-4 text-right font-semibold text-emerald-400">{s.Ground_Clearance_mm}</td>
                    <td className="py-3 px-4 font-mono text-slate-300">{s.Tyres}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 6: Master Table 5 - Images */}
        {viewMode === 't5_images' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Image_ID</th>
                  <th className="py-3 px-4">Variant_ID</th>
                  <th className="py-3 px-4">Image_Type</th>
                  <th className="py-3 px-4">Preview & Image_URL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {images.map((img, idx) => (
                  <tr key={img.Image_ID} className={idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-900/50'}>
                    <td className="py-3 px-4 font-mono text-amber-400 font-semibold">{img.Image_ID}</td>
                    <td className="py-3 px-4 font-mono text-purple-400">{img.Variant_ID}</td>
                    <td className="py-3 px-4"><span className="bg-slate-800 px-2.5 py-1 rounded text-slate-300">{img.Image_Type}</span></td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        <img src={img.Image_URL} alt={img.Image_Type} className="w-12 h-9 object-cover rounded-lg border border-slate-700" />
                        <a href={img.Image_URL} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline truncate max-w-sm">
                          {img.Image_URL}
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
};
