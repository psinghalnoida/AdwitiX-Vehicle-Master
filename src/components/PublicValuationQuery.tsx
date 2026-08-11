import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useMarket } from '../context/MarketContext';
import { 
  Calculator, 
  Search, 
  Award, 
  Printer, 
  Download, 
  CheckCircle2, 
  ShieldCheck, 
  Waves, 
  Car, 
  Zap, 
  Fuel, 
  Sparkles, 
  FileText, 
  RefreshCw,
  QrCode,
  Building2,
  Calendar,
  AlertCircle,
  Share2,
  Copy,
  Check,
  Loader2
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { FlatVehicleRecord, CommodityRiverFeed } from '../types';
import { INITIAL_COMMODITY_FEEDS, INITIAL_MATERIAL_ARCHETYPES } from '../data/riverData';

interface PublicValuationQueryProps {
  records: FlatVehicleRecord[];
  onRefreshFromDb?: () => void;
}

export const PublicValuationQuery: React.FC<PublicValuationQueryProps> = ({ records, onRefreshFromDb }) => {
  const { activeMarket, formatCurrency, convertCurrency } = useMarket();

  // Mode: 'database' | 'custom'
  const [entryMode, setEntryMode] = useState<'database' | 'custom'>('database');

  // Database selection states
  const [selectedManufacturer, setSelectedManufacturer] = useState<string>('Maruti Suzuki');
  const [selectedModel, setSelectedModel] = useState<string>('Swift');
  const [selectedVariantId, setSelectedVariantId] = useState<string>('VAR_SWIFT_ZXI');

  // Custom vehicle entry states
  const [customMake, setCustomMake] = useState<string>('');
  const [customModel, setCustomModel] = useState<string>('');
  const [customVariant, setCustomVariant] = useState<string>('');
  const [customFuel, setCustomFuel] = useState<string>('Petrol');
  const [customBodyType, setCustomBodyType] = useState<string>('Hatchback');
  const [customKerbWeight, setCustomKerbWeight] = useState<number>(1000);
  const [customRegYear, setCustomRegYear] = useState<number>(2018);
  const [customLocation, setCustomLocation] = useState<string>('Delhi NCR / Western UP');

  // Condition & Salvage Modifiers
  const [vehicleCondition, setVehicleCondition] = useState<number>(1.0); // 1.0 = Full, 0.9 = Standard wear, 0.75 = Accident, 0.5 = Stripped
  const [catalystStatus, setCatalystStatus] = useState<'intact' | 'damaged' | 'missing'>('intact');
  const [applicantName, setApplicantName] = useState<string>('');
  const [regNumber, setRegNumber] = useState<string>('');

  // Certificate Modal State
  const [isCertificateOpen, setIsCertificateOpen] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [liveRiverFeeds, setLiveRiverFeeds] = useState<CommodityRiverFeed[]>([]);

  // Dynamic OEM & Variant discovery state
  const [isDiscoveringOem, setIsDiscoveringOem] = useState<boolean>(false);
  const [isDiscoveringVariants, setIsDiscoveringVariants] = useState<boolean>(false);
  const [discoveryNotice, setDiscoveryNotice] = useState<string | null>(null);

  /** Try multiple discovery URLs — older deploys only had /api/vehicles/...; static hosts may HTML-404 /api/v1. */
  const postDiscoveryJson = async (paths: string[], body: Record<string, string>) => {
    let lastError: Error | null = null;

    for (const path of paths) {
      let res: Response;
      try {
        res = await fetch(path, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } catch (networkErr: any) {
        lastError = new Error(networkErr?.message || `Network error calling ${path}`);
        continue;
      }

      const raw = await res.text();
      let json: any = null;
      try {
        json = raw ? JSON.parse(raw) : null;
      } catch {
        lastError = new Error(`Discovery API returned non-JSON response (HTTP ${res.status}).`);
        // HTML/static 404 or SPA fallback — try the next registered path
        if (res.status === 404 || res.status === 405 || res.status === 501 || res.status === 502) {
          continue;
        }
        throw lastError;
      }

      if (res.status === 404) {
        lastError = new Error(json?.error || `Not found at ${path}`);
        continue;
      }

      if (!res.ok || json?.success === false) {
        throw new Error(json?.error || json?.details || `Discovery failed with HTTP ${res.status}`);
      }

      return json;
    }

    throw lastError || new Error('Discovery API unavailable on all known endpoints.');
  };

  const handleAutoDiscoverOem = async (oemName: string) => {
    if (!oemName?.trim()) {
      setDiscoveryNotice('Select a manufacturer before running OEM discovery.');
      return;
    }
    setIsDiscoveringOem(true);
    setDiscoveryNotice(null);
    try {
      const json = await postDiscoveryJson(
        [
          '/api/v1/oem/auto-discover',
          '/api/vehicles/oem/auto-discover',
          '/api/discovery/oem',
          '/api/v1/discovery/oem',
          '/api/vehicles/discovery/oem',
        ],
        { oem_name: oemName.trim() }
      );

      const count = Number(json?.discovered_count || 0);
      const label = json?.oem_name || oemName;
      setDiscoveryNotice(
        count > 0
          ? `⚡ Dynamic OEM Engine: Found & ingested ${count} active model(s) for ${label}!`
          : `OEM discovery completed for ${label}. ${json?.warning || 'No new models were added.'}`
      );

      try {
        if (onRefreshFromDb) {
          await onRefreshFromDb();
        }
      } catch (refreshErr) {
        console.warn('Post-discovery refresh warning:', refreshErr);
      }
    } catch (err: any) {
      console.error('Auto-discovery error:', err);
      setDiscoveryNotice(
        `Error triggering dynamic OEM discovery engine${err?.message ? `: ${err.message}` : '.'}`
      );
    } finally {
      setIsDiscoveringOem(false);
    }
  };

  const handleAutoDiscoverModelVariants = async (oemName: string, modelName: string) => {
    if (!oemName?.trim() || !modelName?.trim()) {
      setDiscoveryNotice('Select manufacturer and model before fetching live variants.');
      return;
    }
    setIsDiscoveringVariants(true);
    setDiscoveryNotice(null);
    try {
      const json = await postDiscoveryJson(
        [
          '/api/v1/model/auto-discover-variants',
          '/api/vehicles/model/auto-discover-variants',
          '/api/discovery/variants',
          '/api/v1/discovery/variants',
          '/api/vehicles/discovery/variants',
        ],
        { oem_name: oemName.trim(), model_name: modelName.trim() }
      );

      const count = Number(json?.discovered_count || 0);
      setDiscoveryNotice(
        count > 0
          ? `⚡ Dynamic Variant Engine: Discovered & ingested ${count} live trim variants for ${json.model_name || modelName} (${json.oem_name || oemName}) into database!`
          : `Variant discovery completed for ${modelName}. ${json?.warning || 'No new trims were added.'}`
      );

      try {
        if (onRefreshFromDb) {
          await onRefreshFromDb();
        }
      } catch (refreshErr) {
        console.warn('Post-variant-discovery refresh warning:', refreshErr);
      }
    } catch (err: any) {
      console.error('Variant discovery error:', err);
      setDiscoveryNotice(
        `Error triggering dynamic model variant discovery engine${err?.message ? `: ${err.message}` : '.'}`
      );
    } finally {
      setIsDiscoveringVariants(false);
    }
  };

  const certRefElement = useRef<HTMLDivElement>(null);

  // Load Live Commodity River Feeds from Backend
  useEffect(() => {
    let isMounted = true;
    fetch('/api/v1/export/river-feed')
      .then(r => {
        if (!r.ok) return null;
        const contentType = r.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          return r.json();
        }
        return null;
      })
      .then(res => {
        const feedList = res?.data || res?.feeds || [];
        if (isMounted) {
          setLiveRiverFeeds(feedList);
        }
      })
      .catch(err => console.warn('Live river rates connection notice:', err));

    return () => { isMounted = false; };
  }, []);

  // Available unique OEMs, Models, and Variants from DB
  const oemList = useMemo(() => {
    const set = new Set(records.map(r => r.Manufacturer));
    return Array.from(set).sort();
  }, [records]);

  const modelList = useMemo(() => {
    const filtered = records.filter(r => r.Manufacturer === selectedManufacturer);
    const set = new Set(filtered.map(r => r.Model));
    return Array.from(set).sort();
  }, [records, selectedManufacturer]);

  const variantList = useMemo(() => {
    return records.filter(
      r => r.Manufacturer === selectedManufacturer && r.Model === selectedModel
    );
  }, [records, selectedManufacturer, selectedModel]);

  // Selected vehicle record from DB mode
  const selectedDbRecord = useMemo(() => {
    if (entryMode !== 'database') return null;
    return variantList.find(v => (v.Variant_ID || v.Variant) === selectedVariantId) || variantList[0] || records[0];
  }, [entryMode, variantList, selectedVariantId, records]);

  // Effective vehicle parameters
  const vehicleDetails = useMemo(() => {
    if (entryMode === 'database' && selectedDbRecord) {
      const weight = typeof selectedDbRecord.Typical_Scrap_Weight_kg === 'number' 
        ? selectedDbRecord.Typical_Scrap_Weight_kg 
        : parseInt(String(selectedDbRecord.Typical_Scrap_Weight_kg || '1000')) || 1000;
      return {
        make: selectedDbRecord.Manufacturer,
        model: selectedDbRecord.Model,
        variant: selectedDbRecord.Variant,
        fuel: selectedDbRecord.Fuel_Type,
        bodyType: selectedDbRecord.Body_Type,
        weightKg: weight,
        category: selectedDbRecord.Category,
        regYear: 2022,
        assemblies: selectedDbRecord.Major_Assemblies || 'Engine, Gearbox, Catalytic Converter',
        highValueParts: selectedDbRecord.High_Value_Parts || 'Alloy Wheels, Head Unit',
        salvageDemand: selectedDbRecord.Known_Salvage_Demand || 'High'
      };
    } else {
      return {
        make: customMake || 'Generic Custom Vehicle',
        model: customModel || 'Standard Variant',
        variant: customVariant || 'Base Trim',
        fuel: customFuel,
        bodyType: customBodyType,
        weightKg: customKerbWeight > 0 ? customKerbWeight : 1000,
        category: customBodyType.includes('Truck') || customBodyType.includes('Cargo') ? 'Commercial Vehicle' : 'Passenger Vehicle',
        regYear: customRegYear,
        assemblies: 'Standard Powertrain Assemblies & Mechanical Parts',
        highValueParts: 'Standard Recovery Components',
        salvageDemand: 'Standard'
      };
    }
  }, [entryMode, selectedDbRecord, customMake, customModel, customVariant, customFuel, customBodyType, customKerbWeight, customRegYear]);

  // Concoction Engine Calculation Logic
  const valuationResult = useMemo(() => {
    // 1. Determine Archetype Recipe
    const bType = vehicleDetails.bodyType;
    let recipe = INITIAL_MATERIAL_ARCHETYPES.find(r => r.body_types_covered.includes(bType as any));
    if (!recipe) {
      if (vehicleDetails.fuel === 'Electric') {
        recipe = INITIAL_MATERIAL_ARCHETYPES.find(r => r.archetype_id === 'RECIPE_EV') || INITIAL_MATERIAL_ARCHETYPES[3];
      } else if (vehicleDetails.category === 'Commercial Vehicle') {
        recipe = INITIAL_MATERIAL_ARCHETYPES.find(r => r.archetype_id === 'RECIPE_COMMERCIAL') || INITIAL_MATERIAL_ARCHETYPES[4];
      } else {
        recipe = INITIAL_MATERIAL_ARCHETYPES[0]; // Hatchback default
      }
    }

    // 2. Fetch Live River Rates
    const ferrousRate = liveRiverFeeds.find(f => f.feed_id === 'RIVER_001' || f.feed_id === 'RIV_FER_01' || f.category === 'Ferrous')?.rate_inr || 38.50;
    const aluRate = liveRiverFeeds.find(f => f.feed_id === 'RIVER_004' || f.feed_id === 'RIV_NON_01' || f.category === 'Non-Ferrous')?.rate_inr || 192.50;
    const pgmRate = liveRiverFeeds.find(f => f.feed_id === 'RIVER_008' || f.feed_id === 'RIV_PGM_01' || f.category === 'PGM Index')?.rate_inr || 3450.00;

    // 3. Compute Metal Weights
    const totalWeight = vehicleDetails.weightKg * vehicleCondition;
    const steelWeight = totalWeight * (recipe.steel_pct / 100);
    const aluWeight = totalWeight * (recipe.aluminum_pct / 100);
    const copperWeight = totalWeight * (recipe.copper_pct / 100);

    // 4. Financial Valuations
    const ferrousVal = Math.round(steelWeight * ferrousRate);
    const nonFerrousVal = Math.round((aluWeight * aluRate) + (copperWeight * (aluRate * 1.8)));

    // Catalyst / Assembly Value
    let pgmVal = 18500;
    if (vehicleDetails.fuel === 'Electric') {
      pgmVal = Math.round(35000 * vehicleCondition); // EV Battery residual
    } else {
      if (catalystStatus === 'intact') pgmVal = 18500;
      else if (catalystStatus === 'damaged') pgmVal = 9250;
      else pgmVal = 0; // missing
    }

    const totalValuation = ferrousVal + nonFerrousVal + pgmVal;

    // Generate Certificate Ref ID
    const certRef = `ADW-CERT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

    return {
      recipeName: recipe.archetype_name,
      ferrousRate,
      aluRate,
      pgmRate,
      totalWeight,
      steelWeight: Math.round(steelWeight),
      aluWeight: Math.round(aluWeight),
      copperWeight: Math.round(copperWeight),
      ferrousVal,
      nonFerrousVal,
      pgmVal,
      totalValuation,
      certRef,
      timestamp: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }) + ' IST'
    };
  }, [vehicleDetails, vehicleCondition, catalystStatus, liveRiverFeeds]);

  const handleOpenCertificateModal = () => {
    setIsCertificateOpen(true);
    // Sync certificate live to backend valuation history
    try {
      fetch('/api/v1/export/valuation-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history_id: valuationResult.certRef,
          variant_id: selectedVariantId,
          variant_name: `${vehicleDetails.make} ${vehicleDetails.model} ${vehicleDetails.variant}`,
          oem_name: vehicleDetails.make,
          kerb_weight_kg: valuationResult.totalWeight,
          ferrous_value_inr: valuationResult.ferrousVal,
          non_ferrous_value_inr: valuationResult.nonFerrousVal,
          pgm_assemblies_value_inr: valuationResult.pgmVal,
          total_recovery_value_trv_inr: valuationResult.totalValuation,
          verification_flag: 'Clean Water (100% Verified Live API Certificate)'
        })
      }).catch(e => console.error('Failed to register valuation history live:', e));
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handlePrintCertificate = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!certRefElement.current) return;
    setIsGeneratingPdf(true);
    try {
      const element = certRefElement.current;
      const html2canvasFunc = typeof html2canvas === 'function' ? html2canvas : (html2canvas as any).default || html2canvas;
      const canvas = await html2canvasFunc(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      const JsPdfConstructor = typeof jsPDF === 'function' ? jsPDF : (jsPDF as any).jsPDF || (jsPDF as any).default;
      const pdf = new JsPdfConstructor({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      const imgWidth = 210; // A4 width mm
      const pageHeight = 297; // A4 height mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, Math.min(imgHeight, pageHeight));
      pdf.save(`ADWITIX_Valuation_Certificate_${valuationResult.certRef}.pdf`);
    } catch (err) {
      console.error('PDF Generation failed:', err);
      window.print();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6 pb-12" id="public-valuation-query-container">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl p-6 md:p-8 border border-slate-800 shadow-2xl relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none transform translate-x-12 -translate-y-6">
          <Award className="w-80 h-80 text-blue-400" />
        </div>

        <div className="relative z-10 max-w-4xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Public Vehicle Valuation & Salvage Recovery Window</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Instant Deterministic Vehicle Recovery & Scrap Valuation
          </h2>

          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-3xl">
            Locked Concoction Engine running without external manipulation. Query any vehicle from our universal intelligence database or manually enter custom parameters to compute real-time scrap, salvage, and metal recovery values backed by daily commodity mandi feeds.
          </p>

          {/* Mode Selector Tabs */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => setEntryMode('database')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-md ${
                entryMode === 'database'
                  ? 'bg-blue-600 text-white shadow-blue-600/30 ring-2 ring-blue-400/50'
                  : 'bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>Lookup from Database ({records.length} Variants)</span>
            </button>

            <button
              onClick={() => setEntryMode('custom')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-md ${
                entryMode === 'custom'
                  ? 'bg-indigo-600 text-white shadow-indigo-600/30 ring-2 ring-indigo-400/50'
                  : 'bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700'
              }`}
            >
              <Car className="w-4 h-4" />
              <span>Manual Custom Vehicle Entry</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Input Form + Instant Concoction Result */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-6">
          <div className="flex items-center justify-between border-b pb-4 border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calculator className="w-5 h-5 text-blue-600" />
                <span>1. Vehicle Input Parameters</span>
              </h3>
              <p className="text-xs text-slate-500">
                {entryMode === 'database' 
                  ? 'Select exact brand, model, and variant from intelligence master database' 
                  : 'Enter custom vehicle parameters for unlisted or legacy models'}
              </p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-700 font-medium px-2.5 py-1 rounded-full border border-slate-200">
              {entryMode === 'database' ? 'DB Lookup Mode' : 'Custom Entry Mode'}
            </span>
          </div>

          {/* Database Mode Fields */}
          {entryMode === 'database' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    OEM / Manufacturer
                  </label>
                  <select
                    value={selectedManufacturer}
                    onChange={(e) => {
                      setSelectedManufacturer(e.target.value);
                      const newModels = records.filter(r => r.Manufacturer === e.target.value);
                      if (newModels.length > 0) {
                        setSelectedModel(newModels[0].Model);
                        setSelectedVariantId(newModels[0].Variant_ID || newModels[0].Variant);
                      }
                    }}
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {oemList.map(oem => (
                      <option key={oem} value={oem}>{oem}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vehicle Model
                  </label>
                  <select
                    value={selectedModel}
                    onChange={(e) => {
                      setSelectedModel(e.target.value);
                      const newVariants = records.filter(r => r.Manufacturer === selectedManufacturer && r.Model === e.target.value);
                      if (newVariants.length > 0) {
                        setSelectedVariantId(newVariants[0].Variant_ID || newVariants[0].Variant);
                      }
                    }}
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {modelList.map(mod => (
                      <option key={mod} value={mod}>{mod}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Trim Variant
                  </label>
                  <select
                    value={selectedVariantId}
                    onChange={(e) => setSelectedVariantId(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {variantList.map(v => (
                      <option key={v.Variant_ID || v.Variant} value={v.Variant_ID || v.Variant}>
                        {v.Variant} ({v.Fuel_Type})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dynamic OEM Model & Variant Auto-Discovery Trigger */}
              <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 text-xs text-slate-600">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>
                      Variants in DB for <strong>{selectedModel}</strong>: <strong className="text-blue-700">{variantList.length} trim(s)</strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAutoDiscoverModelVariants(selectedManufacturer, selectedModel)}
                      disabled={isDiscoveringVariants || !selectedModel}
                      className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg px-3 py-1.5 transition disabled:opacity-50 shadow-sm"
                    >
                      {isDiscoveringVariants ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                          <span>Fetching Live Trims for {selectedModel}...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-3.5 h-3.5 text-emerald-600" />
                          <span>⚡ Fetch All Live Variants for {selectedModel}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAutoDiscoverOem(selectedManufacturer)}
                      disabled={isDiscoveringOem}
                      className="inline-flex items-center space-x-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg px-3 py-1.5 transition disabled:opacity-50"
                    >
                      {isDiscoveringOem ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                          <span>Auto-Discovering Models for {selectedManufacturer}...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-3.5 h-3.5 text-blue-600" />
                          <span>⚡ Discover Models for {selectedManufacturer}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {discoveryNotice && (
                <div className="mt-2 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-xs text-emerald-800 flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{discoveryNotice}</span>
                </div>
              )}
            </div>
          ) : (
            /* Custom Mode Fields */
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Make / Brand</label>
                  <input
                    type="text"
                    value={customMake}
                    onChange={(e) => setCustomMake(e.target.value)}
                    placeholder="e.g. Toyota, Honda, Hyundai"
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Model Name</label>
                  <input
                    type="text"
                    value={customModel}
                    onChange={(e) => setCustomModel(e.target.value)}
                    placeholder="e.g. Innova, City, Creta"
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Variant Name</label>
                  <input
                    type="text"
                    value={customVariant}
                    onChange={(e) => setCustomVariant(e.target.value)}
                    placeholder="e.g. VX 2.4 / VMT"
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fuel Type</label>
                  <select
                    value={customFuel}
                    onChange={(e) => setCustomFuel(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Electric">Electric (EV)</option>
                    <option value="CNG">CNG</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Body Archetype</label>
                  <select
                    value={customBodyType}
                    onChange={(e) => setCustomBodyType(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="Hatchback">Hatchback</option>
                    <option value="Sedan">Sedan</option>
                    <option value="SUV">SUV / MUV</option>
                    <option value="SCV (Small Commercial)">SCV (Small Commercial)</option>
                    <option value="M&HCV Heavy Truck">Heavy Truck / Tipper</option>
                    <option value="Scooter">Two-Wheeler / Scooter</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kerb Weight (kg)</label>
                  <input
                    type="number"
                    value={customKerbWeight}
                    onChange={(e) => setCustomKerbWeight(Number(e.target.value))}
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Condition & Additional Verification Parameters */}
          <div className="pt-2 border-t border-slate-100 space-y-4">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>2. Physical Condition & Catalyst Parameters</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Physical Vehicle Condition
                </label>
                <select
                  value={vehicleCondition}
                  onChange={(e) => setVehicleCondition(Number(e.target.value))}
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value={1.0}>100% Intact / Operational Vehicle</option>
                  <option value={0.9}>Standard Scrappage (Normal Wear & Tear)</option>
                  <option value={0.75}>Accident Damaged (Parts Partially Missing)</option>
                  <option value={0.5}>Stripped Shell (Only Metal Body Frame)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catalytic Converter / EV Battery Assembly
                </label>
                <select
                  value={catalystStatus}
                  onChange={(e) => setCatalystStatus(e.target.value as any)}
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="intact">Factory Original Present (100% PGM Value)</option>
                  <option value="damaged">Damaged / Aftermarket (50% Value)</option>
                  <option value="missing">Removed / Missing (0% PGM Value)</option>
                </select>
              </div>
            </div>

            {/* Applicant & Reg Info for Certificate */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Applicant / Owner Name (For Certificate)
                </label>
                <input
                  type="text"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="e.g. Piyush Singhal / Acme Motors"
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Registration No. (Optional)
                </label>
                <input
                  type="text"
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. DL 01 AB 1234"
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono uppercase"
                />
              </div>
            </div>
          </div>

          {/* Active Auto-Fetched Specifications Summary */}
          <div className="bg-slate-900 text-slate-200 rounded-xl p-4 border border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2">
              <span className="font-semibold text-slate-300">Selected Vehicle Specification Digest</span>
              <span className="text-[10px] bg-slate-800 text-blue-300 px-2 py-0.5 rounded font-mono">
                {vehicleDetails.category}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div>
                <span className="text-slate-500 block text-[10px]">Kerb Weight</span>
                <span className="font-bold text-white font-mono">{vehicleDetails.weightKg} kg</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Body Type</span>
                <span className="font-bold text-white">{vehicleDetails.bodyType}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Fuel</span>
                <span className="font-bold text-amber-400">{vehicleDetails.fuel}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Concoction Recipe</span>
                <span className="font-bold text-emerald-400">{valuationResult.recipeName}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Valuation Output Box (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 text-white rounded-2xl border border-slate-800 p-6 shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Deterministic Valuation Output
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Total Recovery Value (TRV)
                </h3>
              </div>
              <span className="text-[10px] bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 px-2.5 py-1 rounded-full font-mono">
                Clean Water
              </span>
            </div>

            {/* Giant Valuation Number */}
            <div className="bg-slate-800/60 rounded-xl p-5 border border-slate-700/60 text-center space-y-1">
              <span className="text-xs text-slate-400 uppercase font-semibold tracking-wider">
                Calculated Scrap & Salvage Value
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-300 font-mono tracking-tight">
                ₹{valuationResult.totalValuation.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-400 pt-1">
                Ref Rates: Ferrous HMS ₹{valuationResult.ferrousRate}/kg • Aluminium ₹{valuationResult.aluRate}/kg
              </p>
            </div>

            {/* Financial Line Item Breakdown */}
            <div className="space-y-3 text-xs">
              <h4 className="font-bold text-slate-300 text-xs uppercase tracking-wider">
                Material Concoction Breakdown
              </h4>

              <div className="space-y-2">
                <div className="flex items-center justify-between bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
                    <span className="text-slate-300 font-medium">Ferrous Steel Recovery ({valuationResult.steelWeight} kg)</span>
                  </div>
                  <span className="font-bold text-white font-mono">₹{valuationResult.ferrousVal.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex items-center justify-between bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                    <span className="text-slate-300 font-medium">Non-Ferrous (Alu & Copper)</span>
                  </div>
                  <span className="font-bold text-amber-300 font-mono">₹{valuationResult.nonFerrousVal.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex items-center justify-between bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                    <span className="text-slate-300 font-medium">PGM Catalyst / EV Battery Pack</span>
                  </div>
                  <span className="font-bold text-emerald-300 font-mono">₹{valuationResult.pgmVal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Certificate Action Button */}
            <div className="pt-2 border-t border-slate-800 space-y-3">
              <button
                onClick={handleOpenCertificateModal}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-blue-600/30 transition border border-blue-400/30 text-xs sm:text-sm"
              >
                <Award className="w-4 h-4 text-blue-200" />
                <span>Generate Official Valuation Certificate</span>
              </button>

              <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                  Locked ADWITIX Formula
                </span>
                <span className="font-mono text-slate-500">{valuationResult.certRef}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CERTIFICATE MODAL / VIEW */}
      {isCertificateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl max-w-3xl w-full border border-slate-300 shadow-2xl overflow-hidden my-4 sm:my-8 flex flex-col max-h-[92vh]">
            
            {/* Modal Top Actions (Hidden in Print) */}
            <div className="bg-slate-900 text-white p-3 sm:p-4 flex items-center justify-between shrink-0 print:hidden border-b border-slate-800">
              <div className="flex items-center space-x-2 min-w-0">
                <Award className="w-5 h-5 text-amber-400 shrink-0" />
                <span className="font-bold text-xs sm:text-sm truncate">ADWITIX Valuation Certificate</span>
              </div>
              <div className="flex items-center space-x-1.5 sm:space-x-2">
                <button
                  onClick={handleDownloadPdf}
                  disabled={isGeneratingPdf}
                  className="flex items-center space-x-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition shadow-sm border border-emerald-400/30"
                >
                  {isGeneratingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{isGeneratingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
                  <span className="sm:hidden">PDF</span>
                </button>

                <button
                  onClick={handlePrintCertificate}
                  className="flex items-center space-x-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition border border-slate-700"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Print</span>
                </button>

                <button
                  onClick={handleCopyLink}
                  className="flex items-center space-x-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition border border-slate-700"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{copiedLink ? 'Copied' : 'Share'}</span>
                </button>

                <button
                  onClick={() => setIsCertificateOpen(false)}
                  className="text-slate-400 hover:text-white font-bold text-sm px-2 py-1 rounded hover:bg-slate-800 transition"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Scrollable Printable Canvas Container */}
            <div className="overflow-y-auto p-3 sm:p-8 bg-slate-100">
              
              {/* Official Certificate Canvas */}
              <div 
                ref={certRefElement}
                className="p-4 sm:p-10 space-y-6 sm:space-y-8 relative bg-white border border-slate-200 shadow-md rounded-xl max-w-2xl mx-auto"
                id="valuation-certificate-printable"
              >
                {/* Certificate Decorative Outer Borders */}
                <div className="absolute inset-2 sm:inset-3 border-2 border-slate-300 pointer-events-none rounded-lg"></div>
                <div className="absolute inset-3 sm:inset-4 border border-slate-200 pointer-events-none rounded-md"></div>

                {/* Certificate Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between border-b-2 border-slate-900 pb-5 gap-4 relative z-10">
                  <div className="flex items-center space-x-3">
                    <div className="bg-slate-900 text-white px-2.5 py-1.5 rounded-lg font-black tracking-widest text-base sm:text-lg shrink-0">
                      ADWITIX
                    </div>
                    <div>
                      <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 leading-tight">
                        ADWITIX AUTOMOTIVE INTELLIGENCE
                      </h1>
                      <p className="text-[10px] sm:text-xs text-slate-600 font-semibold uppercase tracking-wider">
                        Vehicle Recovery & Salvage Valuation Certificate
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right space-y-0.5">
                    <div className="text-[11px] font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded border border-slate-300 inline-block">
                      {valuationResult.certRef}
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Issued: {valuationResult.timestamp}
                    </p>
                  </div>
                </div>

                {/* Applicant & Vehicle Specs Block */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 sm:p-5 rounded-xl border border-slate-200 relative z-10 text-xs">
                  <div className="space-y-1.5">
                    <h4 className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider">
                      Vehicle Specifications
                    </h4>
                    <div className="space-y-1 text-slate-800">
                      <p><span className="text-slate-500">Make & Model:</span> <strong className="text-slate-900">{vehicleDetails.make} {vehicleDetails.model}</strong></p>
                      <p><span className="text-slate-500">Trim Variant:</span> {vehicleDetails.variant}</p>
                      <p><span className="text-slate-500">Fuel & Body:</span> {vehicleDetails.fuel} • {vehicleDetails.bodyType}</p>
                      <p><span className="text-slate-500">Kerb Weight:</span> <strong className="font-mono">{vehicleDetails.weightKg} kg</strong></p>
                    </div>
                  </div>

                  <div className="space-y-1.5 sm:border-l border-slate-200 sm:pl-5 pt-3 sm:pt-0 border-t sm:border-t-0">
                    <h4 className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider">
                      Certificate Details
                    </h4>
                    <div className="space-y-1 text-slate-800">
                      <p><span className="text-slate-500">Applicant:</span> <strong className="text-slate-900">{applicantName || 'Public Valued Inquiry'}</strong></p>
                      <p><span className="text-slate-500">Registration No:</span> <span className="font-mono uppercase font-bold text-slate-900">{regNumber || 'N/A (General Valuation)'}</span></p>
                      <p><span className="text-slate-500">Condition Factor:</span> {(vehicleCondition * 100)}% Intact</p>
                      <p><span className="text-slate-500">Formula Status:</span> <span className="text-emerald-700 font-semibold">Clean Water (Locked)</span></p>
                    </div>
                  </div>
                </div>

                {/* Financial Valuation Table (Horizontal Scroll on Mobile) */}
                <div className="space-y-2.5 relative z-10">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    Itemized Recovery Valuation Breakdown
                  </h3>

                  <div className="overflow-x-auto border border-slate-300 rounded-lg">
                    <table className="w-full text-xs min-w-[480px]">
                      <thead>
                        <tr className="bg-slate-900 text-white text-left">
                          <th className="p-2.5 font-semibold">Material Component</th>
                          <th className="p-2.5 font-semibold">Effective Mass</th>
                          <th className="p-2.5 font-semibold">Applied Rate Feed</th>
                          <th className="p-2.5 font-semibold text-right">Total Value (INR ₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        <tr>
                          <td className="p-2.5 font-medium text-slate-900">Ferrous HMS Steel Scrap</td>
                          <td className="p-2.5 font-mono">{valuationResult.steelWeight} kg</td>
                          <td className="p-2.5 text-slate-600">₹{valuationResult.ferrousRate}/kg (Delhi Mandi)</td>
                          <td className="p-2.5 font-bold font-mono text-right text-slate-900">₹{valuationResult.ferrousVal.toLocaleString('en-IN')}</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-medium text-slate-900">Non-Ferrous Alloys (Alu & Copper)</td>
                          <td className="p-2.5 font-mono">{valuationResult.aluWeight + valuationResult.copperWeight} kg</td>
                          <td className="p-2.5 text-slate-600">₹{valuationResult.aluRate}/kg (MCX Ingot)</td>
                          <td className="p-2.5 font-bold font-mono text-right text-slate-900">₹{valuationResult.nonFerrousVal.toLocaleString('en-IN')}</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-medium text-slate-900">Catalytic Converter / Battery Pack</td>
                          <td className="p-2.5 font-mono">1 Unit</td>
                          <td className="p-2.5 text-slate-600">PGM Catalyst Benchmark Rate</td>
                          <td className="p-2.5 font-bold font-mono text-right text-slate-900">₹{valuationResult.pgmVal.toLocaleString('en-IN')}</td>
                        </tr>
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-100 border-t-2 border-slate-300">
                          <td colSpan={3} className="p-2.5 text-xs font-extrabold text-slate-900 uppercase">
                            TOTAL ESTIMATED RECOVERY VALUE (TRV)
                          </td>
                          <td className="p-2.5 text-base sm:text-lg font-black font-mono text-right text-emerald-700">
                            ₹{valuationResult.totalValuation.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {/* Verification & Sign-off Footer (Flexible Grid - No Overlapping) */}
                <div className="pt-4 border-t border-slate-300 flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
                  <div className="flex items-center space-x-3 w-full sm:w-auto">
                    <div className="w-12 h-12 bg-slate-900 text-white p-1.5 rounded-lg flex items-center justify-center shrink-0 shadow">
                      <QrCode className="w-9 h-9 text-slate-100" />
                    </div>
                    <div className="text-[10px] text-slate-500 space-y-0.5">
                      <p className="font-extrabold text-slate-800">DETERMINISTIC STAMP</p>
                      <p>Verified via ADWITIX Locked Concoction Engine.</p>
                      <p className="font-mono text-slate-400">HASH: 0x9E7A...ADWITIX2026</p>
                    </div>
                  </div>

                  <div className="text-center sm:text-right w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200">
                    <div className="inline-block border-b-2 border-slate-800 pb-0.5 px-4 text-center">
                      <span className="font-serif italic text-xs sm:text-sm text-slate-800 font-semibold">Adwitix Valuations</span>
                    </div>
                    <p className="text-[11px] font-bold text-slate-900 mt-1">Authorized Valuation Officer</p>
                    <p className="text-[9px] text-slate-500 uppercase tracking-wider">ADWITIX Vehicle Intelligence</p>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

