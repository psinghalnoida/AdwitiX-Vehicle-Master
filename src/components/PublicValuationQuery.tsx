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
  Car, 
  Sparkles, 
  QrCode, 
  Share2, 
  Check, 
  Loader2,
  Flame,
  AlertTriangle,
  History,
  Droplets,
  Wrench,
  ShieldAlert,
  Coins,
  Scale
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { toJpeg } from 'html-to-image';
import html2canvasPro from 'html2canvas-pro';
import { FlatVehicleRecord, CommodityRiverFeed } from '../types';
import { normalizeBrandName } from '../utils/brandNormalizer';
import { parseExShowroomPriceInr, estimateDefaultExShowroomPrice, formatPriceLakhsOrCrores } from '../utils/priceNormalizer';

const DYNAMIC_MATERIAL_ARCHETYPES = [
  { archetype_code: 'ARCH_HATCH', archetype_name: 'Hatchback / Small Car', steel_pct: 65, aluminum_pct: 12, copper_pct: 3, rubber_plastic_glass_pct: 20, pgm_base_value_inr: 18500, body_types_covered: ['Hatchback', 'Scooter', 'Sedan'] },
  { archetype_code: 'ARCH_SUV', archetype_name: 'SUV / MUV / Heavy PV', steel_pct: 68, aluminum_pct: 14, copper_pct: 4, rubber_plastic_glass_pct: 14, pgm_base_value_inr: 24500, body_types_covered: ['SUV', 'MUV', 'Coupe', 'Convertible'] },
  { archetype_code: 'ARCH_EV', archetype_name: 'Electric Vehicle (EV)', steel_pct: 45, aluminum_pct: 22, copper_pct: 8, rubber_plastic_glass_pct: 25, pgm_base_value_inr: 35000, body_types_covered: ['EV', 'Electric'] },
  { archetype_code: 'ARCH_CV', archetype_name: 'Commercial Cargo Truck', steel_pct: 75, aluminum_pct: 8, copper_pct: 2, rubber_plastic_glass_pct: 15, pgm_base_value_inr: 14000, body_types_covered: ['Pickup Truck', 'Truck', 'Bus', 'Commercial'] }
];

/**
 * Normalizes commodity rates to ₹/kg and bounds them defensively within realistic Indian scrap recycling market ranges
 */
function getScrapRatePerKg(
  feeds: CommodityRiverFeed[],
  filterKeywords: string[],
  fallbackPerKg: number,
  minPerKg: number,
  maxPerKg: number
): number {
  const match = feeds.find(f => {
    const text = `${f.item_name || ''} ${f.category || ''} ${f.feed_id || ''}`.toLowerCase();
    return filterKeywords.some(kw => text.includes(kw.toLowerCase()));
  });

  if (!match || typeof match.rate_inr !== 'number' || isNaN(match.rate_inr) || match.rate_inr <= 0) {
    return fallbackPerKg;
  }

  let rate = match.rate_inr;
  const unit = (match.unit || '').toLowerCase();

  // If rate was entered per Metric Tonne / Tonne (e.g. ₹38,500/MT, ₹1,85,000/MT or rate > 2000), convert to per kg
  if (unit.includes('tonne') || unit.includes('ton') || unit.includes('mt') || rate > 2000) {
    rate = rate / 1000;
  }

  // Bound to realistic physical market limits for Indian secondary metal recycling
  return Math.max(minPerKg, Math.min(maxPerKg, Number(rate.toFixed(2))));
}

export type SalvageLossReason = 
  | 'ELV' 
  | 'BURNT' 
  | 'MAJOR_FRONTAL' 
  | 'CTL_PARTIAL' 
  | 'FLOODED' 
  | 'THEFT_RECOVERED';

interface LossReasonProfile {
  code: SalvageLossReason;
  name: string;
  badge: string;
  description: string;
  icon: React.ReactNode;
  partsYieldPct: number;
  scrapYieldPct: number;
  dismantlingFeeInr: number;
  colorClass: string;
}

const LOSS_REASON_PROFILES: LossReasonProfile[] = [
  {
    code: 'ELV',
    name: 'End-of-Life Vehicle (ELV - 15+ Yrs / Normal Wear)',
    badge: 'Standard Scrappage',
    description: 'Deregistered aged vehicle. Structural integrity intact. High yield for second-hand mechanic parts & metal scrap.',
    icon: <History className="w-4 h-4 text-emerald-400" />,
    partsYieldPct: 75,
    scrapYieldPct: 100,
    dismantlingFeeInr: 8000,
    colorClass: 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300'
  },
  {
    code: 'BURNT',
    name: 'Total Loss - Burnt / Thermal Damage',
    badge: 'Thermal Total Loss',
    description: 'Severe fire damage. All reusable assemblies & electronics destroyed (0%). Yields HMS-2 grade steel scrap & catalyst PGM.',
    icon: <Flame className="w-4 h-4 text-red-400" />,
    partsYieldPct: 0,
    scrapYieldPct: 70,
    dismantlingFeeInr: 10000,
    colorClass: 'border-red-500/30 bg-red-950/20 text-red-300'
  },
  {
    code: 'MAJOR_FRONTAL',
    name: 'Major Accident - Full Frontal Impact',
    badge: 'Frontal Crash',
    description: 'Front structural & engine accessories destroyed. Rear doors, quarter panels, boot lid, rear axle & catalyst survive (65%).',
    icon: <AlertTriangle className="w-4 h-4 text-amber-400" />,
    partsYieldPct: 35,
    scrapYieldPct: 90,
    dismantlingFeeInr: 12000,
    colorClass: 'border-amber-500/30 bg-amber-950/20 text-amber-300'
  },
  {
    code: 'CTL_PARTIAL',
    name: 'Constructive Total Loss (CTL - Partial Body Damage)',
    badge: 'Insurance CTL',
    description: 'Repair cost exceeds 75% IDV. Core powertrain, side doors, rear body & electronics yield premium secondary part resale (80%+).',
    icon: <Wrench className="w-4 h-4 text-blue-400" />,
    partsYieldPct: 65,
    scrapYieldPct: 85,
    dismantlingFeeInr: 10000,
    colorClass: 'border-blue-500/30 bg-blue-950/20 text-blue-300'
  },
  {
    code: 'FLOODED',
    name: 'Flooded / Water Submerged Vehicle',
    badge: 'Submerged / Water',
    description: 'All ECUs, wiring harnesses & upholstery lost (0%). Structural body shell, doors, glass, suspension & wheels 100% intact.',
    icon: <Droplets className="w-4 h-4 text-cyan-400" />,
    partsYieldPct: 45,
    scrapYieldPct: 95,
    dismantlingFeeInr: 12000,
    colorClass: 'border-cyan-500/30 bg-cyan-950/20 text-cyan-300'
  },
  {
    code: 'THEFT_RECOVERED',
    name: 'Theft Recovered (Stripped / Missing / Tampered Parts)',
    badge: 'Theft / Stripped',
    description: 'Pristine body shell & drivetrain intact. Fast-moving chop-shop targets (ECU, Catalytic Converter, Alloy wheels) missing.',
    icon: <ShieldAlert className="w-4 h-4 text-purple-400" />,
    partsYieldPct: 55,
    scrapYieldPct: 90,
    dismantlingFeeInr: 10000,
    colorClass: 'border-purple-500/30 bg-purple-950/20 text-purple-300'
  }
];

interface PublicValuationQueryProps {
  records: FlatVehicleRecord[];
  onRefreshFromDb?: () => void;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
}

export const PublicValuationQuery: React.FC<PublicValuationQueryProps> = ({ 
  records, 
  onRefreshFromDb,
  searchQuery,
  setSearchQuery
}) => {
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
  const [customExShowroomPrice, setCustomExShowroomPrice] = useState<number>(850000);
  const [exShowroomAdjPct, setExShowroomAdjPct] = useState<number>(0); // Bounded +/-10% regional/state tax variance
  const [customRegYear, setCustomRegYear] = useState<number>(2017);
  const [dbRegYear, setDbRegYear] = useState<number>(2017);

  // Reset Ex-Showroom adjustment when vehicle selection changes
  useEffect(() => {
    setExShowroomAdjPct(0);
  }, [selectedVariantId, selectedModel, selectedManufacturer]);

  // Condition & Salvage Loss Profile
  const [salvageReason, setSalvageReason] = useState<SalvageLossReason>('ELV');
  const [catalystStatus, setCatalystStatus] = useState<'intact' | 'damaged' | 'missing'>('intact');
  const [applicantName, setApplicantName] = useState<string>('');
  const [regNumber, setRegNumber] = useState<string>('');
  const [includeDeregistrationFee, setIncludeDeregistrationFee] = useState<boolean>(true);

  // Certificate Modal State
  const [isCertificateOpen, setIsCertificateOpen] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [liveRiverFeeds, setLiveRiverFeeds] = useState<CommodityRiverFeed[]>([]);

  // Dynamic OEM & Variant discovery state
  const [isDiscoveringOem, setIsDiscoveringOem] = useState<boolean>(false);
  const [isDiscoveringVariants, setIsDiscoveringVariants] = useState<boolean>(false);
  const [discoveryNotice, setDiscoveryNotice] = useState<string | null>(null);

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
    const set = new Set(records.map(r => normalizeBrandName(r.Manufacturer, r.Model)));
    return Array.from(set).map(b => String(b || '')).filter(b => Boolean(b) && b.toLowerCase() !== 'unknown oem' && b.toLowerCase() !== 'oem').sort();
  }, [records]);

  const modelList = useMemo(() => {
    const filtered = records.filter(r => normalizeBrandName(r.Manufacturer, r.Model) === normalizeBrandName(selectedManufacturer));
    const set = new Set(filtered.map(r => r.Model));
    return Array.from(set).filter(Boolean).sort();
  }, [records, selectedManufacturer]);

  const variantList = useMemo(() => {
    return records.filter(
      r => normalizeBrandName(r.Manufacturer, r.Model) === normalizeBrandName(selectedManufacturer) && r.Model === selectedModel
    );
  }, [records, selectedManufacturer, selectedModel]);

  // Ensure selectedModel stays valid when selectedManufacturer or modelList changes
  useEffect(() => {
    if (modelList.length > 0) {
      if (!selectedModel || !modelList.includes(selectedModel)) {
        setSelectedModel(modelList[0]);
      }
    }
  }, [modelList, selectedModel]);

  // Ensure selectedVariantId stays valid when variantList changes
  useEffect(() => {
    if (variantList.length > 0) {
      const currentExists = variantList.some(v => (v.Variant_ID || v.Variant) === selectedVariantId);
      if (!currentExists) {
        setSelectedVariantId(variantList[0].Variant_ID || variantList[0].Variant);
      }
    }
  }, [variantList, selectedVariantId]);

  // Helper function for accurate token & word-boundary search matching
  const matchesSearchTerm = (field: string | undefined | null, query: string): boolean => {
    if (!field || !query) return false;
    const fLower = field.toLowerCase().trim();
    const qLower = query.toLowerCase().trim();
    if (!fLower || !qLower) return false;

    if (fLower === qLower || fLower.startsWith(qLower)) return true;
    if (qLower.includes(' ') && fLower.includes(qLower)) return true;

    // Check individual word boundaries (avoids 'DualTone' matching 'alto')
    const words = fLower.split(/[^a-z0-9]+/);
    for (const w of words) {
      if (w && w.startsWith(qLower)) {
        return true;
      }
    }
    return false;
  };

  // Live Search Results Filter
  const searchResults = useMemo(() => {
    if (!searchQuery || !searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return records.filter(r => {
      const mfg = normalizeBrandName(r.Manufacturer, r.Model);
      if (mfg.toLowerCase() === 'unknown oem') return false;

      return (
        matchesSearchTerm(mfg, q) ||
        matchesSearchTerm(r.Model, q) ||
        matchesSearchTerm(r.Variant, q) ||
        matchesSearchTerm(r.Fuel_Type, q) ||
        matchesSearchTerm(r.Body_Type, q) ||
        matchesSearchTerm(r.Category, q)
      );
    });
  }, [records, searchQuery]);

  // Auto-select top matching vehicle when searchQuery changes
  useEffect(() => {
    if (searchQuery && searchResults.length > 0) {
      const topMatch = searchResults[0];
      setSelectedManufacturer(normalizeBrandName(topMatch.Manufacturer, topMatch.Model));
      setSelectedModel(topMatch.Model);
      setSelectedVariantId(topMatch.Variant_ID || topMatch.Variant);
      setEntryMode('database');
    }
  }, [searchQuery]);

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

      const defaultFallbackPrice = estimateDefaultExShowroomPrice(
        selectedDbRecord.Category,
        selectedDbRecord.Body_Type,
        selectedDbRecord.Model,
        selectedDbRecord.Fuel_Type,
        selectedDbRecord.Manufacturer
      );

      const canonicalExShowroom = parseExShowroomPriceInr(
        selectedDbRecord.Ex_Showroom_Price_INR,
        defaultFallbackPrice
      );

      // Enforce -10% to +10% adjustment bound
      const boundedAdj = Math.max(-10, Math.min(10, exShowroomAdjPct));
      const adjustedExShowroom = Math.round(canonicalExShowroom * (1 + boundedAdj / 100));

      return {
        make: selectedDbRecord.Manufacturer,
        model: selectedDbRecord.Model,
        variant: selectedDbRecord.Variant,
        fuel: selectedDbRecord.Fuel_Type,
        bodyType: selectedDbRecord.Body_Type,
        weightKg: weight,
        category: selectedDbRecord.Category,
        regYear: dbRegYear,
        canonicalExShowroomPriceInr: canonicalExShowroom,
        exShowroomPriceInr: adjustedExShowroom,
        exShowroomAdjPct: boundedAdj,
        assemblies: selectedDbRecord.Major_Assemblies || 'Engine Block, Transmission, Catalytic Converter, Suspension',
        highValueParts: selectedDbRecord.High_Value_Parts || 'Alloy Wheels, Headlamps, Body Shell, ECU Modules',
        salvageDemand: selectedDbRecord.Known_Salvage_Demand || 'High'
      };
    } else {
      return {
        make: customMake || 'Generic Vehicle',
        model: customModel || 'Standard Model',
        variant: customVariant || 'Base Trim',
        fuel: customFuel,
        bodyType: customBodyType,
        weightKg: customKerbWeight > 0 ? customKerbWeight : 1000,
        category: customBodyType.includes('Truck') || customBodyType.includes('Cargo') ? 'Commercial Vehicle' : 'Passenger Vehicle',
        regYear: customRegYear,
        canonicalExShowroomPriceInr: customExShowroomPrice > 0 ? customExShowroomPrice : 850000,
        exShowroomPriceInr: customExShowroomPrice > 0 ? customExShowroomPrice : 850000,
        exShowroomAdjPct: 0,
        assemblies: 'Standard Powertrain Assemblies & Mechanical Parts',
        highValueParts: 'Standard Body Panels & Accessories',
        salvageDemand: 'Standard'
      };
    }
  }, [entryMode, selectedDbRecord, customMake, customModel, customVariant, customFuel, customBodyType, customKerbWeight, customRegYear, dbRegYear, exShowroomAdjPct, customExShowroomPrice]);

  // Selected Loss Reason Profile Metadata
  const activeLossProfile = useMemo(() => {
    return LOSS_REASON_PROFILES.find(p => p.code === salvageReason) || LOSS_REASON_PROFILES[0];
  }, [salvageReason]);

  // 4-Wheel Valuation Engine Computation Logic
  const valuationResult = useMemo(() => {
    // 1. Wheel 1: Material Recipe Breakdown
    const bType = vehicleDetails.bodyType;
    let recipe = DYNAMIC_MATERIAL_ARCHETYPES.find(r => r.body_types_covered.includes(bType as any));
    if (!recipe) {
      if (vehicleDetails.fuel === 'Electric') {
        recipe = DYNAMIC_MATERIAL_ARCHETYPES[2];
      } else if (vehicleDetails.category === 'Commercial Vehicle') {
        recipe = DYNAMIC_MATERIAL_ARCHETYPES[3];
      } else {
        recipe = DYNAMIC_MATERIAL_ARCHETYPES[0];
      }
    }

    // 2. Wheel 2: Fetch Live Commodity Rates (normalized to ₹/kg)
    const ferrousRate = getScrapRatePerKg(liveRiverFeeds, ['ferrous', 'steel', 'hms', 'iron', 'melting'], 38.50, 25.0, 65.0);
    const aluRate = getScrapRatePerKg(liveRiverFeeds, ['aluminum', 'aluminium', 'tense', 'auto cast', 'taint'], 165.00, 110.0, 260.0);
    const copperRate = getScrapRatePerKg(liveRiverFeeds, ['copper', 'berry', 'birch', 'wire', 'harness', 'heavy copper'], 725.00, 450.0, 950.0);
    const pgmRate = getScrapRatePerKg(liveRiverFeeds, ['pgm', 'rhodium', 'platinum', 'palladium'], 3450.00, 1000.0, 25000.0);

    // 3. Material Weight Splits & Non-Metallic Dead Mass Loss
    // Real vehicles contain 18-22% non-metallic dead mass (plastics, rubber tires, foam, glass, fluids) with zero scrap value
    const totalWeight = vehicleDetails.weightKg;
    const metallicYieldFactor = 0.80; // 80% net metallic recoverability
    const netMetallicWeight = totalWeight * metallicYieldFactor;

    const steelWeight = Math.round(netMetallicWeight * (recipe.steel_pct / 100));
    const aluWeight = Math.round(netMetallicWeight * (recipe.aluminum_pct / 100));
    const copperWeight = Math.round(netMetallicWeight * (recipe.copper_pct / 100));

    // 4. Wheel 3: Apply Loss Condition Multipliers
    const partsYieldFactor = activeLossProfile.partsYieldPct / 100;
    const scrapYieldFactor = activeLossProfile.scrapYieldPct / 100;

    // 5. Wheel 4: Vehicle Age & Assembly Depreciation Curve
    const selectedRegYear = vehicleDetails.regYear || 2017;
    const currentYear = new Date().getFullYear();
    const vehicleAgeYears = Math.max(0, currentYear - selectedRegYear);

    // Raw Scrap Commodity Melt Value (Refined vs Bulk Un-processed Scrap Discount)
    // Individual scrappers buy un-dismantled cars at bulk scrap rates (~₹25-30/kg) vs spot refined metal
    const bulkScrapDiscount = vehicleAgeYears >= 15 ? 0.70 : 0.85; // 30% discount for unprocessed bulk vehicle scrap on 15+ Yrs
    const ferrousScrapVal = Math.round(steelWeight * ferrousRate * scrapYieldFactor * bulkScrapDiscount);
    const nonFerrousScrapVal = Math.round(((aluWeight * aluRate) + (copperWeight * copperRate)) * scrapYieldFactor * bulkScrapDiscount);

    // Catalytic Converter / PGM Value Depletion with Age
    // On 15+ year old cars, catalytic converters are heavily degraded, depleted from exhaust heat, or aftermarket pipes
    let pgmVal = 18500;
    if (vehicleDetails.fuel === 'Electric') {
      pgmVal = Math.round(35000 * (salvageReason === 'BURNT' ? 0.1 : 0.85));
    } else {
      if (catalystStatus === 'intact' && salvageReason !== 'THEFT_RECOVERED' && salvageReason !== 'BURNT') {
        pgmVal = vehicleAgeYears >= 15 ? 4000 : vehicleAgeYears >= 10 ? 8500 : 18500;
      } else if (catalystStatus === 'damaged' || salvageReason === 'THEFT_RECOVERED') {
        pgmVal = 3000; // Partial or cut off
      } else if (salvageReason === 'BURNT') {
        pgmVal = vehicleAgeYears >= 15 ? 3500 : 12000;
      } else {
        pgmVal = 0; // missing
      }
    }

    const rawScrapMeltValue = ferrousScrapVal + nonFerrousScrapVal + pgmVal;

    // Assembly Depreciation Factor Schedule
    let ageDepreciationFactor = 0.05;
    if (vehicleAgeYears <= 1) {
      ageDepreciationFactor = 0.85; // 15% age depreciation
    } else if (vehicleAgeYears <= 3) {
      ageDepreciationFactor = 0.70; // 30% age depreciation
    } else if (vehicleAgeYears <= 6) {
      ageDepreciationFactor = 0.50; // 50% age depreciation
    } else if (vehicleAgeYears <= 10) {
      ageDepreciationFactor = 0.30; // 70% age depreciation
    } else if (vehicleAgeYears <= 14) {
      ageDepreciationFactor = 0.15; // 85% age depreciation
    } else {
      ageDepreciationFactor = 0.03; // 97% age depreciation for 15+ Yrs ELV (Parts legally mandated for scrap)
    }

    // Reusable Assemblies & Spare Parts Value (Anchored to Ex-Showroom New Price & Depreciated by Age)
    const baseVehicleExShowroomBenchmark = vehicleDetails.exShowroomPriceInr || 850000;
    const basePartResalePool = Math.round(baseVehicleExShowroomBenchmark * 0.18); // 18% of new ex-showroom value is max recoverable parts pool
    const unagedPartsValue = Math.round(basePartResalePool * partsYieldFactor);
    const reusablePartsValue = Math.round(unagedPartsValue * ageDepreciationFactor);

    // Deductions: Dismantling, Towing & RTO De-registration Fee (Optional)
    const deductionsInr = includeDeregistrationFee ? activeLossProfile.dismantlingFeeInr : 0;

    // Net Fair Acquisition / Salvage Value
    const grossSalvageValue = rawScrapMeltValue + reusablePartsValue;
    const netSalvageValue = Math.max(8000, grossSalvageValue - deductionsInr);

    // Certificate Ref ID
    const certRef = `ADW-CERT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

    return {
      recipeName: recipe.archetype_name,
      ferrousRate,
      aluRate,
      pgmRate,
      totalWeight,
      steelWeight,
      aluWeight,
      copperWeight,
      ferrousScrapVal,
      nonFerrousScrapVal,
      pgmVal,
      rawScrapMeltValue,
      exShowroomPriceInr: baseVehicleExShowroomBenchmark,
      basePartResalePool,
      unagedPartsValue,
      reusablePartsValue,
      vehicleAgeYears,
      selectedRegYear,
      ageDepreciationFactor,
      ageRetentionPct: Math.round(ageDepreciationFactor * 100),
      ageDepreciationPct: Math.round((1 - ageDepreciationFactor) * 100),
      deductionsInr,
      grossSalvageValue,
      netSalvageValue,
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
  }, [vehicleDetails, activeLossProfile, catalystStatus, salvageReason, liveRiverFeeds, includeDeregistrationFee]);

  const handleOpenCertificateModal = () => {
    setIsCertificateOpen(true);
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
          ferrous_value_inr: valuationResult.ferrousScrapVal,
          non_ferrous_value_inr: valuationResult.nonFerrousScrapVal,
          pgm_assemblies_value_inr: valuationResult.pgmVal,
          total_recovery_value_trv_inr: valuationResult.netSalvageValue,
          verification_flag: `3-Wheel Validated (${activeLossProfile.badge})`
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
      let imgData: string | null = null;
      const imgWidth = 210;
      let imgHeight = 297;

      // Strategy 1: html-to-image (Uses native SVG foreignObject, fully supports Tailwind v4 OKLCH colors)
      try {
        const dataUrl = await toJpeg(element, {
          quality: 0.95,
          pixelRatio: 2,
          backgroundColor: '#ffffff',
          cacheBust: true,
        });
        if (dataUrl && dataUrl.startsWith('data:image')) {
          imgData = dataUrl;
          const rect = element.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            imgHeight = (rect.height * imgWidth) / rect.width;
          }
        }
      } catch (htmlToImageErr) {
        console.warn('[PDF Export] html-to-image primary strategy warning:', htmlToImageErr);
      }

      // Strategy 2: html2canvas-pro (Drop-in parser with native OKLCH & CSS Color Level 4 support)
      if (!imgData) {
        try {
          const proFunc = typeof html2canvasPro === 'function' 
            ? html2canvasPro 
            : (html2canvasPro as any).default || html2canvasPro;
          const canvas = await proFunc(element, {
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff',
          });
          imgData = canvas.toDataURL('image/jpeg', 0.95);
          if (canvas.width > 0 && canvas.height > 0) {
            imgHeight = (canvas.height * imgWidth) / canvas.width;
          }
        } catch (proErr) {
          console.warn('[PDF Export] html2canvas-pro fallback warning:', proErr);
        }
      }

      if (imgData) {
        let pdfInstance: any = null;
        try {
          const jsPdfExport = jsPDF as any;
          const ctor = typeof jsPdfExport === 'function' 
            ? jsPdfExport 
            : (jsPdfExport?.jsPDF || jsPdfExport?.default || jsPdfExport);

          if (typeof ctor === 'function') {
            pdfInstance = new ctor('p', 'mm', 'a4');
          }
        } catch (pdfCtorErr) {
          console.warn('[PDF Export] jsPDF constructor initialization fallback:', pdfCtorErr);
        }

        if (pdfInstance) {
          const pageHeight = 297;
          pdfInstance.addImage(imgData, 'JPEG', 0, 0, imgWidth, Math.min(imgHeight, pageHeight));
          pdfInstance.save(`ADWITIX_Valuation_Certificate_${valuationResult?.certRef || 'CERT'}.pdf`);
          return;
        }
      }

      // Final fallback if canvas image rendering fails
      window.print();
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
            <span>4-Wheel Vehicle Salvage & Valuation Engine</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            4-Wheel Deterministic Valuation & Official Certificate Issuer
          </h2>

          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-3xl">
            Select any vehicle variant, its registration year (depreciating surviving assemblies with age), and its specific salvaging condition (ELV, Burnt, Major Accident, CTL, Flooded, or Theft) to compute exact 4-wheel value across <strong>Reusable Assemblies</strong>, <strong>Material Scrap Melt</strong>, <strong>Age Depreciation</strong>, and <strong>Deductions</strong>.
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

      {/* Live Search Results Section */}
      {searchQuery && searchQuery.trim() !== '' && (
        <div id="search-results-section" className="bg-slate-900 text-white rounded-2xl p-5 border border-indigo-500/50 shadow-2xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <Search className="w-5 h-5 text-indigo-400" />
              <h3 className="text-sm font-bold text-white">
                Search Results for <span className="text-cyan-400 font-mono">"{searchQuery}"</span>
              </h3>
              <span className="bg-indigo-900/90 text-indigo-200 text-xs px-2.5 py-0.5 rounded-full border border-indigo-700/60 font-mono font-bold">
                {searchResults.length} Match{searchResults.length === 1 ? '' : 'es'} Found
              </span>
            </div>
            {setSearchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs text-slate-300 hover:text-white bg-slate-800 px-3 py-1 rounded-lg border border-slate-700 transition font-bold"
              >
                ✕ Clear Filter
              </button>
            )}
          </div>

          {searchResults.length === 0 ? (
            <div className="text-center py-6 text-slate-400 text-xs space-y-1">
              <p className="font-bold text-slate-300">No matching vehicles found for "{searchQuery}".</p>
              <p className="text-slate-500">Try searching for "Safari", "Nexon", "Thar", "Creta", "Curvv", "EV", "Diesel", or "Toyota".</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-400">
                Click any matching vehicle below to instantly load its 4-wheel salvaging valuation & specifications:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-72 overflow-y-auto pr-1 no-scrollbar">
                {searchResults.map((rec, idx) => {
                  const mfgClean = normalizeBrandName(rec.Manufacturer, rec.Model);
                  const isSelected = selectedManufacturer === mfgClean && 
                                     selectedModel === rec.Model && 
                                     selectedVariantId === (rec.Variant_ID || rec.Variant);
                  return (
                    <div
                      key={`${rec.Variant_ID || idx}-${rec.Model}-${idx}`}
                      onClick={() => {
                        setSelectedManufacturer(mfgClean);
                        setSelectedModel(rec.Model);
                        setSelectedVariantId(rec.Variant_ID || rec.Variant);
                        setEntryMode('database');
                      }}
                      className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-indigo-600/40 border-indigo-400 text-white ring-2 ring-indigo-400 shadow-lg shadow-indigo-500/20'
                          : 'bg-slate-800/90 border-slate-700/90 text-slate-200 hover:bg-slate-800 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-black text-indigo-300 uppercase tracking-wide text-[10px]">
                          {mfgClean}
                        </span>
                        <span className="bg-slate-700/90 text-slate-200 text-[10px] px-1.5 py-0.5 rounded font-mono font-bold">
                          {rec.Fuel_Type || 'Petrol'}
                        </span>
                      </div>
                      <p className="font-black text-white text-xs truncate">
                        {rec.Model} <span className="font-semibold text-slate-300 text-[11px]">- {rec.Variant}</span>
                      </p>
                      <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-slate-700/60 text-[10px] text-slate-400">
                        <span className="font-medium text-slate-400">{rec.Body_Type || 'SUV'}</span>
                        <span className="text-cyan-300 font-mono font-black">
                          {rec.Ex_Showroom_Price_INR 
                            ? `₹${Number(rec.Ex_Showroom_Price_INR).toLocaleString('en-IN')}`
                            : 'See Specs'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Grid: Input Form + Instant Concoction Result */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-6">
          <div className="flex items-center justify-between border-b pb-4 border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calculator className="w-5 h-5 text-blue-600" />
                <span>Wheel 1: Vehicle Variant & Spec Selection</span>
              </h3>
              <p className="text-xs text-slate-500">
                {entryMode === 'database' 
                  ? 'Select brand, model, and variant from master database' 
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
                      const newMfg = e.target.value;
                      setSelectedManufacturer(newMfg);
                      const newModels = records.filter(r => normalizeBrandName(r.Manufacturer, r.Model) === normalizeBrandName(newMfg));
                      if (newModels.length > 0) {
                        setSelectedModel(newModels[0].Model);
                        const newVariants = records.filter(r => normalizeBrandName(r.Manufacturer, r.Model) === normalizeBrandName(newMfg) && r.Model === newModels[0].Model);
                        if (newVariants.length > 0) {
                          setSelectedVariantId(newVariants[0].Variant_ID || newVariants[0].Variant);
                        }
                      }
                    }}
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none font-semibold"
                  >
                    {oemList.map(mfg => (
                      <option key={mfg} value={mfg}>{mfg}</option>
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
                      const newVariants = records.filter(r => normalizeBrandName(r.Manufacturer, r.Model) === normalizeBrandName(selectedManufacturer) && r.Model === e.target.value);
                      if (newVariants.length > 0) {
                        setSelectedVariantId(newVariants[0].Variant_ID || newVariants[0].Variant);
                      }
                    }}
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none font-semibold"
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
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none font-semibold text-blue-700"
                  >
                    {variantList.map(v => (
                      <option key={v.Variant_ID || v.Variant} value={v.Variant_ID || v.Variant}>
                        {v.Variant} ({v.Fuel_Type || 'Petrol'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Fixed Ex-Showroom Price & Bounded +/-10% Regional Adjustment */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 pb-2.5">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Canonical OEM Cost New Benchmark
                    </span>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-base font-extrabold text-slate-900 font-mono">
                        ₹{vehicleDetails.exShowroomPriceInr.toLocaleString('en-IN')}
                      </span>
                      {vehicleDetails.exShowroomAdjPct !== 0 && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          vehicleDetails.exShowroomAdjPct > 0 
                            ? 'bg-amber-100 text-amber-800 border border-amber-200' 
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          {vehicleDetails.exShowroomAdjPct > 0 ? `+${vehicleDetails.exShowroomAdjPct}% Tax` : `${vehicleDetails.exShowroomAdjPct}% Discount`}
                        </span>
                      )}
                      <span className="text-xs text-slate-500 font-medium">
                        (Base OEM: ₹{(vehicleDetails.canonicalExShowroomPriceInr || 850000).toLocaleString('en-IN')})
                      </span>
                    </div>
                  </div>

                  <div className="text-right sm:text-right">
                    <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 inline-block font-mono">
                      Max Spare Part Pool (18%): ₹{valuationResult.basePartResalePool.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Controlled +/-10% Regional Adjustment Control */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      Regional State Tax & Dealer Variance (Bounded ±10%)
                    </span>
                    <span className="font-bold text-indigo-700 font-mono">
                      {exShowroomAdjPct > 0 ? `+${exShowroomAdjPct}%` : `${exShowroomAdjPct}%`}
                    </span>
                  </div>

                  {/* Preset Pills */}
                  <div className="flex flex-wrap gap-1.5 items-center">
                    {[-10, -5, 0, 5, 10].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setExShowroomAdjPct(pct)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-all ${
                          exShowroomAdjPct === pct
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {pct === 0 ? '0% Nominal' : `${pct > 0 ? '+' : ''}${pct}%`}
                      </button>
                    ))}

                    <input
                      type="range"
                      min="-10"
                      max="10"
                      step="1"
                      value={exShowroomAdjPct}
                      onChange={(e) => setExShowroomAdjPct(Number(e.target.value))}
                      className="flex-1 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 min-w-[100px]"
                    />
                  </div>

                  <p className="text-[10px] text-slate-500 leading-snug">
                    Variant Cost New is anchored to OEM canonical specifications. Regional road taxes, RTO state levies, or dealer discounts are strictly restricted to a controlled ±10% margin.
                  </p>
                </div>
              </div>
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
                    placeholder="e.g. Toyota, Honda, Mahindra"
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Model Name</label>
                  <input
                    type="text"
                    value={customModel}
                    onChange={(e) => setCustomModel(e.target.value)}
                    placeholder="e.g. Innova, City, Bolero"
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

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Ex-Showroom Cost New (₹)</span>
                  <span className="text-[10px] text-blue-700 font-mono font-bold">Part Pool (18%): ₹{valuationResult.basePartResalePool.toLocaleString('en-IN')}</span>
                </label>
                <input
                  type="number"
                  value={customExShowroomPrice}
                  onChange={(e) => setCustomExShowroomPrice(Number(e.target.value))}
                  placeholder="e.g. 850000"
                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 font-mono font-bold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Wheel 4: Vehicle Age & Assembly Depreciation Curve */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <History className="w-4 h-4 text-indigo-600" />
                <span>Wheel 4: Vehicle Age & Assembly Depreciation Curve</span>
              </h4>
              <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold border border-indigo-200">
                Age Retention: {valuationResult.ageRetentionPct}%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Registration Year (Vehicle Age in Service)
                </label>
                <select
                  value={entryMode === 'database' ? dbRegYear : customRegYear}
                  onChange={(e) => {
                    const yr = Number(e.target.value);
                    if (entryMode === 'database') setDbRegYear(yr);
                    else setCustomRegYear(yr);
                  }}
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                >
                  {Array.from({ length: 22 }, (_, i) => new Date().getFullYear() - i).map(yr => {
                    const age = new Date().getFullYear() - yr;
                    let label = `${yr} (${age} Year${age === 1 ? '' : 's'} Old)`;
                    if (age >= 15) label += ' • ELV Scrappage Tier';
                    return <option key={yr} value={yr}>{label}</option>;
                  })}
                </select>
                <p className="text-[10px] text-slate-500 mt-1.5 leading-snug">
                  Surviving assemblies depreciate rapidly with vehicle age due to wear, mechanical degradation, and model obsolescence.
                </p>
              </div>

              <div className="flex flex-col justify-between bg-white p-3 rounded-lg border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">Assembly Value Retention:</span>
                  <span className="font-bold text-indigo-700 font-mono text-sm">{valuationResult.ageRetentionPct}%</span>
                </div>

                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200 p-0.5">
                  <div 
                    className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${valuationResult.ageRetentionPct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5 font-mono">
                  <span>Age Deprec: <strong className="text-rose-600">-{valuationResult.ageDepreciationPct}%</strong></span>
                  <span>Age: <strong className="text-slate-800">{valuationResult.vehicleAgeYears} yrs ({valuationResult.selectedRegYear})</strong></span>
                </div>
              </div>
            </div>
          </div>

          {/* Wheel 3: Condition & Salvaging Loss Reason */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Wheel 3: Reason for Salvaging & Vehicle Loss Condition</span>
              </h4>
              <span className="text-[10px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded font-bold border border-amber-200">
                6-Scenario Matrix
              </span>
            </div>

            {/* Condition Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LOSS_REASON_PROFILES.map((profile) => {
                const isSelected = salvageReason === profile.code;
                return (
                  <button
                    key={profile.code}
                    type="button"
                    onClick={() => setSalvageReason(profile.code)}
                    className={`text-left p-3.5 rounded-xl border transition flex flex-col justify-between space-y-2 cursor-pointer ${
                      isSelected 
                        ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/40 shadow-sm' 
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {profile.icon}
                        <span className="font-bold text-xs text-slate-900">{profile.badge}</span>
                      </div>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />}
                    </div>

                    <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
                      {profile.description}
                    </p>

                    <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-200/60 font-mono text-slate-500">
                      <span>Parts: <strong className="text-emerald-700">{profile.partsYieldPct}%</strong></span>
                      <span>Scrap: <strong className="text-blue-700">{profile.scrapYieldPct}%</strong></span>
                      <span>Fee: <strong className="text-slate-700">₹{profile.dismantlingFeeInr}</strong></span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Additional Verification Info for Certificate */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 mt-2 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

              {/* Optional RTO Deregistration Fee Toggle */}
              <div className="pt-2.5 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="flex items-center space-x-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeDeregistrationFee}
                    onChange={(e) => setIncludeDeregistrationFee(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    Deduct RTO Deregistration & Dismantling Fee (₹{activeLossProfile.dismantlingFeeInr.toLocaleString('en-IN')})
                  </span>
                </label>
                <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-medium border ${
                  includeDeregistrationFee 
                    ? 'bg-rose-50 text-rose-700 border-rose-200' 
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}>
                  {includeDeregistrationFee ? `-₹${activeLossProfile.dismantlingFeeInr.toLocaleString('en-IN')} Applied` : 'Fee Excluded (₹0)'}
                </span>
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
                  4-Wheel Valuation Summary
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {vehicleDetails.make} {vehicleDetails.model}
                </h3>
                <p className="text-xs text-slate-400">
                  {vehicleDetails.variant} • {activeLossProfile.badge} ({valuationResult.vehicleAgeYears}y old)
                </p>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-400 block uppercase">Net Acquisition</span>
                <span className="text-xl font-black font-mono text-emerald-400">
                  ₹{valuationResult.netSalvageValue.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* 4-Wheel Itemized Output Blocks */}
            <div className="space-y-3 text-xs">
              {/* Reusable Assemblies Yield */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-200 block">1. Reusable Parts Resale Yield</span>
                  <span className="text-[11px] text-slate-400">
                    Surviving assemblies ({activeLossProfile.partsYieldPct}% yield × {valuationResult.ageRetentionPct}% age retention)
                  </span>
                </div>
                <span className="font-bold text-blue-300 font-mono text-sm">
                  + ₹{valuationResult.reusablePartsValue.toLocaleString('en-IN')}
                </span>
              </div>

              {/* Raw Metal Melt Scrap Yield */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-200 block">2. Raw Scrap Metal Melt Yield</span>
                  <span className="text-[11px] text-slate-400">Ferrous, Alloys & Catalyst ({valuationResult.totalWeight}kg)</span>
                </div>
                <span className="font-bold text-emerald-300 font-mono text-sm">
                  + ₹{valuationResult.rawScrapMeltValue.toLocaleString('en-IN')}
                </span>
              </div>

              {/* Deductions */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-200 block">
                    3. Dismantling & RTO Fees {includeDeregistrationFee ? '' : '(Waived / Optional)'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {includeDeregistrationFee ? 'Yard labor, transport & deregistration' : 'Deregistration fee excluded by user choice'}
                  </span>
                </div>
                <span className={`font-bold font-mono text-sm ${includeDeregistrationFee ? 'text-rose-400' : 'text-slate-400'}`}>
                  {includeDeregistrationFee ? `- ₹${valuationResult.deductionsInr.toLocaleString('en-IN')}` : '₹0'}
                </span>
              </div>
            </div>

            {/* Certificate Action Button */}
            <div className="pt-2 border-t border-slate-800 space-y-3">
              <button
                onClick={handleOpenCertificateModal}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-blue-600/30 transition border border-blue-400/30 text-xs sm:text-sm"
              >
                <Award className="w-4 h-4 text-blue-200" />
                <span>Issue Official Valuation Certificate</span>
              </button>

              <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                  Validated MoRTH / RVSF Standard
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
                <span className="font-bold text-xs sm:text-sm truncate">ADWITIX Official Valuation Certificate</span>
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
                        Official Vehicle Salvage & Valuation Certificate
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
                      Vehicle & Loss Details
                    </h4>
                    <div className="space-y-1 text-slate-800">
                      <p><span className="text-slate-500">Make & Model:</span> <strong className="text-slate-900">{vehicleDetails.make} {vehicleDetails.model}</strong></p>
                      <p><span className="text-slate-500">Trim Variant:</span> {vehicleDetails.variant}</p>
                      <p><span className="text-slate-500">Ex-Showroom Cost New:</span> <strong className="text-slate-900">₹{valuationResult.exShowroomPriceInr.toLocaleString('en-IN')}</strong></p>
                      <p><span className="text-slate-500">Fuel & Body:</span> {vehicleDetails.fuel} • {vehicleDetails.bodyType}</p>
                      <p><span className="text-slate-500">Kerb Weight:</span> <strong className="font-mono">{vehicleDetails.weightKg} kg</strong></p>
                      <p><span className="text-slate-500">Loss Reason:</span> <strong className="text-blue-700">{activeLossProfile.badge}</strong></p>
                    </div>
                  </div>

                  <div className="space-y-1.5 sm:border-l border-slate-200 sm:pl-5 pt-3 sm:pt-0 border-t sm:border-t-0">
                    <h4 className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider">
                      Certificate Applicant & Age Spec
                    </h4>
                    <div className="space-y-1 text-slate-800">
                      <p><span className="text-slate-500">Applicant:</span> <strong className="text-slate-900">{applicantName || 'Public Valued Inquiry'}</strong></p>
                      <p><span className="text-slate-500">Registration No:</span> <span className="font-mono uppercase font-bold text-slate-900">{regNumber || 'N/A (General Valuation)'}</span></p>
                      <p><span className="text-slate-500">Vehicle Age:</span> <strong className="text-slate-900">{valuationResult.vehicleAgeYears} Yrs ({valuationResult.selectedRegYear})</strong></p>
                      <p><span className="text-slate-500">Part Retention:</span> <strong className="text-indigo-700">{valuationResult.ageRetentionPct}%</strong> <span className="text-[10px] text-slate-500">({valuationResult.ageDepreciationPct}% Depreciated)</span></p>
                      <p><span className="text-slate-500">Formula Status:</span> <span className="text-emerald-700 font-semibold">4-Wheel Verified (MoRTH Standard)</span></p>
                    </div>
                  </div>
                </div>

                {/* Financial Valuation Table */}
                <div className="space-y-2.5 relative z-10">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    4-Wheel Valuation Breakdown
                  </h3>

                  <div className="overflow-x-auto border border-slate-300 rounded-lg">
                    <table className="w-full text-xs min-w-[480px]">
                      <thead>
                        <tr className="bg-slate-900 text-white text-left">
                          <th className="p-2.5 font-semibold">Valuation Component</th>
                          <th className="p-2.5 font-semibold">Description / Mass</th>
                          <th className="p-2.5 font-semibold text-right">Value (INR ₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        <tr>
                          <td className="p-2.5 font-medium text-slate-900">1. Reusable Parts Resale Yield</td>
                          <td className="p-2.5 text-slate-600">
                            Surviving Assemblies ({activeLossProfile.partsYieldPct}% Condition × {valuationResult.ageRetentionPct}% Age Retention)
                          </td>
                          <td className="p-2.5 font-bold font-mono text-right text-slate-900">₹{valuationResult.reusablePartsValue.toLocaleString('en-IN')}</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-medium text-slate-900">2. Ferrous Steel Scrap</td>
                          <td className="p-2.5 text-slate-600">{valuationResult.steelWeight} kg @ ₹{valuationResult.ferrousRate}/kg</td>
                          <td className="p-2.5 font-bold font-mono text-right text-slate-900">₹{valuationResult.ferrousScrapVal.toLocaleString('en-IN')}</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-medium text-slate-900">3. Non-Ferrous Alloys (Alu & Copper)</td>
                          <td className="p-2.5 text-slate-600">{valuationResult.aluWeight + valuationResult.copperWeight} kg @ Spot MCX Rates</td>
                          <td className="p-2.5 font-bold font-mono text-right text-slate-900">₹{valuationResult.nonFerrousScrapVal.toLocaleString('en-IN')}</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-medium text-slate-900">4. Catalytic Converter / Battery Residual</td>
                          <td className="p-2.5 text-slate-600">PGM / Battery Unit Content</td>
                          <td className="p-2.5 font-bold font-mono text-right text-slate-900">₹{valuationResult.pgmVal.toLocaleString('en-IN')}</td>
                        </tr>
                        <tr className={`bg-slate-50 ${includeDeregistrationFee ? 'text-rose-700' : 'text-slate-600'}`}>
                          <td className="p-2.5 font-medium">5. Less Dismantling & RTO Fees</td>
                          <td className="p-2.5">
                            {includeDeregistrationFee ? 'Dismantling, Towing & RTO Deregistration' : 'RTO Deregistration & Yard Fee Waived / Excluded'}
                          </td>
                          <td className="p-2.5 font-bold font-mono text-right">
                            {includeDeregistrationFee ? `- ₹${valuationResult.deductionsInr.toLocaleString('en-IN')}` : '₹0'}
                          </td>
                        </tr>
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-100 border-t-2 border-slate-300">
                          <td colSpan={2} className="p-2.5 text-xs font-extrabold text-slate-900 uppercase">
                            NET FAIR SALVAGE / ACQUISITION VALUE
                          </td>
                          <td className="p-2.5 text-base sm:text-lg font-black font-mono text-right text-emerald-700">
                            ₹{valuationResult.netSalvageValue.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {/* Verification & Sign-off Footer */}
                <div className="pt-4 border-t border-slate-300 flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
                  <div className="flex items-center space-x-3 w-full sm:w-auto">
                    <div className="w-12 h-12 bg-slate-900 text-white p-1.5 rounded-lg flex items-center justify-center shrink-0 shadow">
                      <QrCode className="w-9 h-9 text-slate-100" />
                    </div>
                    <div className="text-[10px] text-slate-500 space-y-0.5">
                      <p className="font-extrabold text-slate-800">DETERMINISTIC STAMP</p>
                      <p>Verified via ADWITIX 3-Wheel Valuation Engine.</p>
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
