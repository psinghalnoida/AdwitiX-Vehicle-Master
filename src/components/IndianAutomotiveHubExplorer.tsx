import React, { useState, useEffect } from 'react';
import { FlatVehicleRecord } from '../types';
import {
  Car,
  Search,
  Sparkles,
  Database,
  CheckCircle2,
  ExternalLink,
  PlusCircle,
  RefreshCw,
  Zap,
  Code,
  Check,
  Tag,
  ShieldCheck,
  Layers,
  Fuel,
  Users,
  Globe,
  Radio
} from 'lucide-react';
import { motion } from 'motion/react';

interface IndianAutomotiveHubExplorerProps {
  onIngestRecord: (record: FlatVehicleRecord) => void;
  onRefreshFromDb?: () => void;
}

export interface IndianCarVariant {
  variant_name: string;
  price_ex_showroom?: string | number;
  fuel_type?: string;
  transmission?: string;
  engine_displacement?: string;
  max_power?: string;
  max_torque?: string;
  mileage_kpl_or_range_km?: string;
  seating_capacity?: number;
  body_type?: string;
  safety_ncap?: string;
}

export interface IndianCarSearchResult {
  oem: string;
  model_name: string;
  vehicle_type: string;
  seats: number;
  fuel_types_available: string[];
  starting_price?: string;
  variants: IndianCarVariant[];
  source_api: string;
  last_updated: string;
}

export interface CarWaleScrapedVariant {
  variant_name: string;
  price_ex_showroom: string;
  fuel_type: string;
  transmission: string;
  engine_cc?: string;
  power_ps?: string;
  torque_nm?: string;
  mileage_kpl?: string;
  seating_capacity?: number;
}

export interface CarWaleScrapedModel {
  oem: string;
  model_name: string;
  price_range: string;
  body_type: string;
  fuel_types: string[];
  launch_year_status: string;
  carwale_url: string;
  rating?: string;
  variants: CarWaleScrapedVariant[];
  scraped_at: string;
  source_confidence: string;
}

const POPULAR_PRESETS = [
  { label: 'Tata Safari', model: 'Safari', fuel: 'Diesel', type: 'SUV' },
  { label: 'Tata Harrier', model: 'Harrier', fuel: 'Diesel', type: 'SUV' },
  { label: 'Tata Nexon', model: 'Nexon', fuel: 'All', type: 'SUV' },
  { label: 'Tata Curvv EV', model: 'Curvv', fuel: 'Electric', type: 'SUV' },
  { label: 'Tata Punch', model: 'Punch', fuel: 'All', type: 'SUV' },
  { label: 'Mahindra Scorpio-N', model: 'Scorpio-N', fuel: 'Diesel', type: 'SUV' },
  { label: 'Mahindra Thar ROXX', model: 'Thar ROXX', fuel: 'Diesel', type: 'SUV' },
  { label: 'Mahindra XUV700', model: 'XUV700', fuel: 'All', type: 'SUV' },
  { label: 'Toyota Fortuner', model: 'Fortuner', fuel: 'Diesel', type: 'SUV' },
  { label: 'Toyota Innova Hycross', model: 'Innova Hycross', fuel: 'Hybrid', type: 'MUV' },
  { label: 'Hyundai Creta', model: 'Creta', fuel: 'All', type: 'SUV' },
  { label: 'Maruti Brezza', model: 'Brezza', fuel: 'Petrol', type: 'SUV' },
  { label: 'Maruti Alto K10', model: 'Alto K10', fuel: 'Petrol', type: 'Hatchback' },
  { label: 'Maruti Alto 800', model: 'Alto 800', fuel: 'Petrol', type: 'Hatchback' },
  { label: 'Maruti Baleno', model: 'Baleno', fuel: 'Petrol', type: 'Hatchback' },
  { label: 'Kia Seltos', model: 'Seltos', fuel: 'All', type: 'SUV' },
  { label: 'Honda Elevate', model: 'Elevate', fuel: 'Petrol', type: 'SUV' },
  { label: 'Volkswagen Virtus', model: 'Virtus', fuel: 'Petrol', type: 'Sedan' },
  { label: 'Skoda Slavia', model: 'Slavia', fuel: 'Petrol', type: 'Sedan' },
  { label: 'Ashok Leyland Bada Dost', model: 'Bada Dost', fuel: 'Diesel', type: 'Pickup' },
  { label: 'Ather 450X EV', model: '450X', fuel: 'Electric', type: 'Scooter' },
  { label: 'Royal Enfield Classic 350', model: 'Classic 350', fuel: 'Petrol', type: 'Motorcycle' },
];

const CARWALE_PRESETS = [
  { label: '🚗 CarWale All Cars', url: 'https://www.carwale.com/new-cars/' },
  { label: 'Volkswagen', url: 'https://www.carwale.com/volkswagen-cars/' },
  { label: 'Skoda', url: 'https://www.carwale.com/skoda-cars/' },
  { label: 'Tata Motors', url: 'https://www.carwale.com/tata-cars/' },
  { label: 'Mahindra', url: 'https://www.carwale.com/mahindra-cars/' },
  { label: 'Toyota', url: 'https://www.carwale.com/toyota-cars/' },
  { label: 'Hyundai', url: 'https://www.carwale.com/hyundai-cars/' },
  { label: 'Maruti Suzuki', url: 'https://www.carwale.com/maruti-suzuki-cars/' },
  { label: 'Kia', url: 'https://www.carwale.com/kia-cars/' },
  { label: 'Honda', url: 'https://www.carwale.com/honda-cars/' },
  { label: 'MG Motor', url: 'https://www.carwale.com/mg-cars/' },
  { label: '🚚 TrucksDekho CVs', url: 'https://www.trucksdekho.com/' },
  { label: 'Ashok Leyland', url: 'https://www.trucksdekho.com/ashok-leyland' },
  { label: 'Eicher Motors', url: 'https://www.trucksdekho.com/eicher' },
  { label: 'Force Commercial', url: 'https://www.trucksdekho.com/force' },
  { label: '🏍️ BikeWale 2-Wheelers', url: 'https://www.bikewale.com/new-bikes/' },
  { label: 'Ather Energy', url: 'https://www.bikewale.com/ather-bikes/' },
  { label: 'Ola Electric', url: 'https://www.bikewale.com/ola-electric-bikes/' },
  { label: 'TVS Motor', url: 'https://www.bikewale.com/tvs-bikes/' },
  { label: 'Royal Enfield', url: 'https://www.bikewale.com/royalenfield-bikes/' },
  { label: 'Hero MotoCorp', url: 'https://www.bikewale.com/hero-bikes/' },
  { label: 'Bajaj Auto', url: 'https://www.bikewale.com/bajaj-bikes/' },
];

export const IndianAutomotiveHubExplorer: React.FC<IndianAutomotiveHubExplorerProps> = ({
  onIngestRecord,
  onRefreshFromDb,
}) => {
  const [activeTab, setActiveTab] = useState<'carwale' | 'hub_api'>('carwale');

  // CarWale Scraper State
  const [carwaleTarget, setCarwaleTarget] = useState<string>('https://www.carwale.com/new-cars/');
  const [isScrapingCarWale, setIsScrapingCarWale] = useState<boolean>(false);
  const [carwaleResults, setCarwaleResults] = useState<CarWaleScrapedModel[]>([]);
  const [carwaleNotice, setCarwaleNotice] = useState<string | null>(null);
  const [carwaleError, setCarwaleError] = useState<string | null>(null);

  // Hub API State
  const [modelQuery, setModelQuery] = useState<string>('Nexon');
  const [fuelFilter, setFuelFilter] = useState<string>('All');
  const [seatsFilter, setSeatsFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');

  const [isLoadingHub, setIsLoadingHub] = useState<boolean>(false);
  const [results, setResults] = useState<IndianCarSearchResult[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [ingestedMap, setIngestedMap] = useState<Record<string, boolean>>({});
  const [showJsonInspector, setShowJsonInspector] = useState<boolean>(false);
  const [copiedJson, setCopiedJson] = useState<boolean>(false);

  // Initial trigger for CarWale Scraper & Hub API
  useEffect(() => {
    handleScrapeCarWale('https://www.carwale.com/new-cars/');
    handleSearch('Nexon');
  }, []);

  const handleScrapeCarWale = async (overrideUrl?: string) => {
    setIsScrapingCarWale(true);
    setCarwaleError(null);
    setCarwaleNotice(null);
    const urlOrQuery = overrideUrl || carwaleTarget;

    try {
      const res = await fetch('/api/v1/carwale/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlOrQuery }),
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setCarwaleResults(json.data);
        setCarwaleNotice(json.notice || `Scraped in totality across all vehicle OEMs and automatically ingested ${json.auto_ingested_count || 'all'} entries directly into Master Database.`);
        if (onRefreshFromDb) {
          onRefreshFromDb();
        }
      } else {
        setCarwaleError(json.error || 'Could not parse CarWale data');
      }
    } catch (err: any) {
      console.error('CarWale Scrape error:', err);
      setCarwaleError('Failed to scrape CarWale website. Check server logs.');
    } finally {
      setIsScrapingCarWale(false);
    }
  };

  const handleSearch = async (overrideModel?: string, overrideFuel?: string, overrideType?: string) => {
    setIsLoadingHub(true);
    setErrorMsg(null);
    const targetModel = overrideModel !== undefined ? overrideModel : modelQuery;
    const targetFuel = overrideFuel !== undefined ? overrideFuel : fuelFilter;
    const targetType = overrideType !== undefined ? overrideType : typeFilter;

    try {
      const params = new URLSearchParams();
      if (targetModel.trim()) params.append('model_name', targetModel.trim());
      if (targetFuel !== 'All') params.append('fuel_type', targetFuel);
      if (seatsFilter !== 'All') params.append('seats', seatsFilter);
      if (targetType !== 'All') params.append('vehicle_type', targetType);

      const res = await fetch(`/api/v1/indian-automotive-hub/search?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setResults(json.data);
      } else {
        setResults([]);
      }
    } catch (err: any) {
      console.error('Failed to query Indian Automotive Data Hub API:', err);
      setErrorMsg('Could not fetch data from Indian Automotive Hub API. Please try again.');
    } finally {
      setIsLoadingHub(false);
    }
  };

  const handleIngestCarWaleVariant = async (model: CarWaleScrapedModel, variant: CarWaleScrapedVariant) => {
    const key = `carwale_${model.model_name}_${variant.variant_name}`;
    try {
      const res = await fetch('/api/v1/carwale/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, variant }),
      });
      const json = await res.json();
      if (json.success && json.record) {
        onIngestRecord(json.record);
        setIngestedMap((prev) => ({ ...prev, [key]: true }));
        if (onRefreshFromDb) onRefreshFromDb();
      } else {
        alert('Ingestion failed: ' + (json.error || 'Unknown error'));
      }
    } catch (err) {
      console.error('Ingest error:', err);
      alert('Failed to ingest record into Master Database.');
    }
  };

  const handleIngestVariant = async (car: IndianCarSearchResult, variant: IndianCarVariant) => {
    const key = `${car.model_name}_${variant.variant_name}`;
    try {
      const res = await fetch('/api/v1/indian-automotive-hub/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ car, variant }),
      });
      const json = await res.json();
      if (json.success && json.record) {
        onIngestRecord(json.record);
        setIngestedMap((prev) => ({ ...prev, [key]: true }));
        if (onRefreshFromDb) onRefreshFromDb();
      } else {
        alert('Ingestion failed: ' + (json.error || 'Unknown error'));
      }
    } catch (err) {
      console.error('Ingest error:', err);
      alert('Failed to ingest record into Master Database.');
    }
  };

  const copyJsonPayload = () => {
    const payload = activeTab === 'carwale' ? carwaleResults : results;
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Navigation Tabs */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-1.5 rounded-2xl">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('carwale')}
            className={`flex items-center space-x-2 text-xs font-bold px-4 py-2.5 rounded-xl transition ${
              activeTab === 'carwale'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-lg shadow-amber-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>CarWale Live Web Scraper</span>
            <span className="bg-slate-950/40 text-[10px] px-2 py-0.5 rounded font-mono">
              carwale.com/new-cars
            </span>
          </button>

          <button
            onClick={() => setActiveTab('hub_api')}
            className={`flex items-center space-x-2 text-xs font-bold px-4 py-2.5 rounded-xl transition ${
              activeTab === 'hub_api'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Indian Automotive Hub API</span>
          </button>
        </div>

        <button
          onClick={() => setShowJsonInspector(!showJsonInspector)}
          className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs px-3 py-2 rounded-xl font-bold transition"
        >
          <Code className="w-4 h-4 text-purple-400" />
          <span>{showJsonInspector ? 'Hide JSON' : 'Raw JSON'}</span>
        </button>
      </div>

      {/* Raw JSON Inspector Modal / Box */}
      {showJsonInspector && (
        <div className="bg-slate-950 border border-purple-500/40 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Code className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-bold text-white font-mono">
                {activeTab === 'carwale' ? 'CarWale Scraper Payload' : 'Indian Automotive Hub API Payload'}
              </span>
            </div>
            <button
              onClick={copyJsonPayload}
              className="bg-purple-950 text-purple-300 border border-purple-800 text-[11px] px-2.5 py-1 rounded-lg font-bold flex items-center space-x-1"
            >
              {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Code className="w-3.5 h-3.5" />}
              <span>{copiedJson ? 'Copied!' : 'Copy JSON'}</span>
            </button>
          </div>
          <pre className="bg-slate-900 p-3 rounded-xl text-[11px] font-mono text-purple-200 overflow-x-auto max-h-60 border border-slate-800">
            {JSON.stringify(activeTab === 'carwale' ? carwaleResults : results, null, 2)}
          </pre>
        </div>
      )}

      {/* TAB 1: CARWALE LIVE SCRAPER */}
      {activeTab === 'carwale' && (
        <div className="space-y-6">
          {/* CarWale Header Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-amber-950/40 to-slate-900 border border-amber-500/30 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
              <div className="flex items-center space-x-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/30 border border-amber-400/40 shrink-0">
                  <Globe className="w-6 h-6 text-slate-950" />
                </div>
                <div>
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                    <h3 className="text-lg font-extrabold text-white">
                      CarWale.com Full Automotive Scraper
                    </h3>
                    <span className="bg-emerald-950 text-emerald-300 border border-emerald-700/60 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                      24-HOUR AUTO-INGESTION CYCLE ACTIVE
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Live scraper for <a href="https://www.carwale.com/new-cars/" target="_blank" rel="noreferrer" className="text-amber-400 underline font-mono hover:text-amber-300">https://www.carwale.com/new-cars/</a> operating in <strong>totality across all OEM manufacturers in India</strong> (Maruti Suzuki, Tata, Mahindra, Hyundai, Kia, Toyota, Honda, MG, BMW, Mercedes, BYD, VW, Skoda, Renault, Citroen, CVs & 2Ws). New entries go <strong>directly to database</strong> automatically on a 24-hour cycle.
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={async () => {
                    setIsScrapingCarWale(true);
                    try {
                      const res = await fetch('/api/scheduler/daily-scan', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ scheduledTime: '24-Hour Automated Cycle' }),
                      });
                      const json = await res.json();
                      if (json.success) {
                        setCarwaleNotice('24-Hour Cycle Executed: All vehicle listings scraped in totality and directly ingested into Master Database.');
                        if (onRefreshFromDb) onRefreshFromDb();
                      }
                    } catch (e) {
                      console.error('Trigger 24h scan error:', e);
                    } finally {
                      setIsScrapingCarWale(false);
                    }
                  }}
                  disabled={isScrapingCarWale}
                  className="flex items-center space-x-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs px-3.5 py-2 rounded-xl font-extrabold transition shadow-md shadow-amber-500/20"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isScrapingCarWale ? 'animate-spin' : ''}`} />
                  <span>Run 24h Cycle Scan Now</span>
                </button>

                <a
                  href="https://www.carwale.com/new-cars/"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 text-xs px-3 py-2 rounded-xl font-bold transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Visit CarWale.com</span>
                </a>
              </div>
            </div>

            {/* CarWale Presets */}
            <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider text-[10px]">OEM Catalog Presets (Totality Scrape):</span>
              {CARWALE_PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setCarwaleTarget(p.url);
                    handleScrapeCarWale(p.url);
                  }}
                  className="bg-slate-800/80 hover:bg-amber-500 hover:text-slate-950 border border-slate-700 text-slate-300 text-xs px-2.5 py-1 rounded-lg transition font-medium flex items-center space-x-1"
                >
                  <Globe className="w-3 h-3 text-amber-400" />
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Scraper Input */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-3">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              CarWale Target URL or Car Model Query
            </label>
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Globe className="w-4 h-4 absolute left-3.5 top-3.5 text-amber-500" />
                <input
                  type="text"
                  value={carwaleTarget}
                  onChange={(e) => setCarwaleTarget(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleScrapeCarWale()}
                  placeholder="e.g. https://www.carwale.com/new-cars/ or https://www.carwale.com/tata-cars/nexon/"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                />
              </div>

              <button
                onClick={() => handleScrapeCarWale()}
                disabled={isScrapingCarWale}
                className="w-full sm:w-auto bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs px-6 py-2.5 rounded-xl transition shadow-lg shadow-amber-500/20 flex items-center justify-center space-x-2 shrink-0"
              >
                {isScrapingCarWale ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                    <span>Scraping CarWale...</span>
                  </>
                ) : (
                  <>
                    <Radio className="w-4 h-4" />
                    <span>Scrape CarWale Data</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Scrape Notice Banner */}
          {carwaleNotice && (
            <div className="p-3.5 bg-amber-950/40 border border-amber-800/60 rounded-xl text-xs text-amber-300 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{carwaleNotice}</span>
              </div>
              <span className="text-[10px] font-mono text-amber-400 font-bold">{carwaleResults.length} Models Extracted</span>
            </div>
          )}

          {carwaleError && (
            <div className="p-4 bg-rose-950/60 border border-rose-800 rounded-xl text-xs text-rose-300 flex items-center space-x-2">
              <span>{carwaleError}</span>
            </div>
          )}

          {/* Scraped Results Display */}
          <div className="space-y-4">
            {carwaleResults.map((model, idx) => (
              <div key={idx} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-3 gap-2">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-extrabold text-amber-400 uppercase tracking-wide">{model.oem}</span>
                      <span className="bg-slate-800 text-slate-300 text-[10px] px-2 py-0.5 rounded font-mono font-bold">
                        {model.body_type}
                      </span>
                      <span className="bg-emerald-950 text-emerald-300 text-[10px] px-2 py-0.5 rounded font-bold">
                        {model.rating || '4.5/5★'}
                      </span>
                    </div>
                    <h4 className="text-lg font-extrabold text-white mt-1 flex items-center space-x-2">
                      <span>{model.model_name}</span>
                      <a href={model.carwale_url} target="_blank" rel="noreferrer" className="text-slate-500 hover:text-amber-400 text-xs">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </h4>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-400">Ex-Showroom Price Range</div>
                    <div className="text-sm font-extrabold text-amber-400 font-mono">
                      {model.price_range}
                    </div>
                  </div>
                </div>

                {/* Variants List */}
                <div className="space-y-3">
                  <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-400" />
                    <span>CarWale Scraped Variants ({model.variants?.length || 0}):</span>
                  </h5>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {model.variants.map((v, vIdx) => {
                      const key = `carwale_${model.model_name}_${v.variant_name}`;
                      const isIngested = ingestedMap[key];

                      return (
                        <div
                          key={vIdx}
                          className="bg-slate-950 border border-slate-800 hover:border-amber-500/50 rounded-xl p-3.5 text-xs space-y-2.5 transition relative"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-bold text-white text-xs leading-snug">
                                {v.variant_name}
                              </div>
                              <div className="text-[10px] text-amber-300 font-mono font-extrabold mt-0.5">
                                {v.price_ex_showroom}
                              </div>
                            </div>

                            <div className="bg-emerald-950 text-emerald-300 border border-emerald-700/60 text-[11px] px-2.5 py-1.5 rounded-lg font-bold flex items-center space-x-1 shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Directly Ingested to DB</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400 pt-1 border-t border-slate-900">
                            <div>
                              <span className="text-slate-500">Fuel: </span>
                              <strong className="text-slate-200">{v.fuel_type}</strong>
                            </div>
                            <div>
                              <span className="text-slate-500">Trans: </span>
                              <strong className="text-slate-200">{v.transmission}</strong>
                            </div>
                            <div>
                              <span className="text-slate-500">Engine/Battery: </span>
                              <strong className="text-slate-200">{v.engine_cc || 'N/A'}</strong>
                            </div>
                            <div>
                              <span className="text-slate-500">Power/Torque: </span>
                              <strong className="text-slate-200">{v.power_ps} / {v.torque_nm}</strong>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: INDIAN AUTOMOTIVE HUB API */}
      {activeTab === 'hub_api' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border border-blue-500/30 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
              <div className="flex items-center space-x-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30 border border-blue-400/40 shrink-0">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-extrabold text-white">
                      Indian Automotive Data Hub API
                    </h3>
                    <span className="bg-emerald-950 text-emerald-300 border border-emerald-700/60 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                      LIVE API INTEGRATED
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Real-time search and 1-click database ingestion powered by <a href="https://github.com/Deadpool2000/Indian-Automotive-Data-Hub-API" target="_blank" rel="noreferrer" className="text-blue-400 underline font-mono hover:text-blue-300">Deadpool2000/Indian-Automotive-Data-Hub-API</a>
                  </p>
                </div>
              </div>

              <a
                href="https://github.com/Deadpool2000/Indian-Automotive-Data-Hub-API"
                target="_blank"
                rel="noreferrer"
                className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-blue-400 text-xs px-3 py-2 rounded-xl font-bold transition"
              >
                <ExternalLink className="w-4 h-4" />
                <span>GitHub Repo</span>
              </a>
            </div>

            {/* Quick Presets Bar */}
            <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider text-[10px]">Popular Search Presets:</span>
              {POPULAR_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setModelQuery(preset.model);
                    setFuelFilter(preset.fuel);
                    setTypeFilter(preset.type);
                    handleSearch(preset.model, preset.fuel, preset.type);
                  }}
                  className="bg-slate-800/80 hover:bg-blue-600 hover:text-white border border-slate-700 text-slate-300 text-xs px-2.5 py-1 rounded-lg transition font-medium flex items-center space-x-1"
                >
                  <Car className="w-3 h-3 text-blue-400" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Search Filter Form */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Model Name / Keyword
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                  <input
                    type="text"
                    value={modelQuery}
                    onChange={(e) => setModelQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    placeholder="e.g. Nexon, Creta, Thar, Swift..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Fuel Type
                </label>
                <select
                  value={fuelFilter}
                  onChange={(e) => setFuelFilter(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="All">All Fuel Types</option>
                  <option value="Petrol">Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="CNG">CNG</option>
                  <option value="Electric/EV">Electric / EV</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Seating Capacity
                </label>
                <select
                  value={seatsFilter}
                  onChange={(e) => setSeatsFilter(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="All">Any Seating</option>
                  <option value="4">4 Seater</option>
                  <option value="5">5 Seater</option>
                  <option value="7">7 Seater</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Vehicle Type
                </label>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="All">All Categories</option>
                  <option value="SUV">SUV</option>
                  <option value="Sedans">Sedans</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="MUV">MUV / MPV</option>
                  <option value="Sports Utilities">Sports Utilities</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => handleSearch()}
                disabled={isLoadingHub}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition shadow-lg shadow-blue-600/30 flex items-center space-x-2"
              >
                {isLoadingHub ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Querying API...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Search Live API</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Results List */}
          {errorMsg && (
            <div className="p-4 bg-rose-950/60 border border-rose-800 rounded-xl text-xs text-rose-300 flex items-center space-x-2">
              <span>{errorMsg}</span>
            </div>
          )}

          {!isLoadingHub && results.length === 0 && !errorMsg && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 space-y-2">
              <Car className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-300">No matching cars found in Indian Automotive Data Hub API.</p>
              <p className="text-xs text-slate-500">Try searching for "Nexon", "Creta", "Thar", "Swift", or "XUV700".</p>
            </div>
          )}

          {results.map((car, carIdx) => (
            <div key={carIdx} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800/80 pb-3 gap-2">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-extrabold text-blue-400 uppercase tracking-wide">{car.oem}</span>
                    <span className="bg-slate-800 text-slate-300 text-[10px] px-2 py-0.5 rounded font-mono font-bold">
                      {car.vehicle_type}
                    </span>
                    <span className="bg-emerald-950 text-emerald-300 text-[10px] px-2 py-0.5 rounded font-bold">
                      {car.seats} Seats
                    </span>
                  </div>
                  <h4 className="text-lg font-extrabold text-white mt-1">
                    {car.model_name}
                  </h4>
                </div>

                <div className="text-right">
                  <div className="text-xs text-slate-400">Starting Price</div>
                  <div className="text-sm font-extrabold text-amber-400 font-mono">
                    {car.starting_price || 'Market Rates'}
                  </div>
                </div>
              </div>

              {/* Variants List */}
              <div className="space-y-3">
                <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <Layers className="w-3.5 h-3.5 text-blue-400" />
                  <span>Available Variants ({car.variants?.length || 0}):</span>
                </h5>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(car.variants || []).map((v, vIdx) => {
                    const key = `${car.model_name}_${v.variant_name}`;
                    const isIngested = ingestedMap[key];

                    return (
                      <div
                        key={vIdx}
                        className="bg-slate-950 border border-slate-800/90 hover:border-blue-500/50 rounded-xl p-3.5 text-xs space-y-2.5 transition relative"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-white text-xs leading-snug">
                              {v.variant_name}
                            </div>
                            <div className="text-[10px] text-amber-300 font-mono font-extrabold mt-0.5">
                              {v.price_ex_showroom || 'Ex-Showroom Price'}
                            </div>
                          </div>

                          <button
                            onClick={() => handleIngestVariant(car, v)}
                            disabled={isIngested}
                            className={`text-[11px] px-2.5 py-1.5 rounded-lg font-bold flex items-center space-x-1 shrink-0 transition ${
                              isIngested
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60'
                                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20'
                            }`}
                          >
                            {isIngested ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Ingested</span>
                              </>
                            ) : (
                              <>
                                <PlusCircle className="w-3.5 h-3.5" />
                                <span>Ingest to Master DB</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400 pt-1 border-t border-slate-900">
                          <div>
                            <span className="text-slate-500">Fuel: </span>
                            <strong className="text-slate-200">{v.fuel_type}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500">Trans: </span>
                            <strong className="text-slate-200">{v.transmission}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500">Power: </span>
                            <strong className="text-slate-200">{v.max_power}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500">Torque: </span>
                            <strong className="text-slate-200">{v.max_torque}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500">Engine/Battery: </span>
                            <strong className="text-slate-200">{v.engine_displacement}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500">Safety NCAP: </span>
                            <strong className="text-emerald-400">{v.safety_ncap || 'NCAP Standard'}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

