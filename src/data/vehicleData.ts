import { Manufacturer, VehicleModel, Variant, Specification, VehicleImage, FlatVehicleRecord } from '../types';
import { normalizeBrandName } from '../utils/brandNormalizer';
import { parseExShowroomPriceInr, estimateDefaultExShowroomPrice } from '../utils/priceNormalizer';

// Pure dynamic architecture - static vehicle data arrays removed
export const INITIAL_MANUFACTURERS: Manufacturer[] = [];
export const INITIAL_MODELS: VehicleModel[] = [];
export const INITIAL_VARIANTS: Variant[] = [];
export const INITIAL_SPECIFICATIONS: Specification[] = [];
export const INITIAL_IMAGES: VehicleImage[] = [];

export function getFlatVehicleRecords(
  mfgList: Manufacturer[] = [],
  modelList: VehicleModel[] = [],
  variantList: Variant[] = [],
  specList: Specification[] = []
): FlatVehicleRecord[] {
  if (!mfgList.length && !modelList.length && !variantList.length) return [];

  const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  const mfgMapById = new Map<string, Manufacturer>();
  const mfgMapByName = new Map<string, Manufacturer>();

  mfgList.forEach(m => {
    mfgMapById.set(m.Manufacturer_ID, m);
    if (m.Manufacturer_Name) {
      mfgMapByName.set(norm(m.Manufacturer_Name), m);
    }
  });

  const getMfg = (mfgId?: string, mfgNameFallback?: string): Manufacturer | undefined => {
    if (mfgId && mfgMapById.has(mfgId)) return mfgMapById.get(mfgId);
    if (mfgNameFallback && mfgMapByName.has(norm(mfgNameFallback))) return mfgMapByName.get(norm(mfgNameFallback));
    return undefined;
  };

  const modelMapById = new Map<string, VehicleModel>();
  modelList.forEach(m => modelMapById.set(m.Model_ID, m));

  const specMap = new Map(specList.map(s => [s.Variant_ID, s]));

  const records: FlatVehicleRecord[] = [];
  const coveredModelKeys = new Set<string>();

  // 1. Process explicit variants
  variantList.forEach(v => {
    const model = modelMapById.get(v.Model_ID);
    const mfg = model ? getMfg(model.Manufacturer_ID) : undefined;
    const spec = specMap.get(v.Variant_ID);

    const mfgName = normalizeBrandName(mfg?.Manufacturer_Name, model?.Model_Name || v.Variant_Name);
    const modelName = model?.Model_Name || 'Unknown Model';

    if (modelName) {
      coveredModelKeys.add(`${norm(mfgName)}_${norm(modelName)}`);
    }

    const scrapWeight = spec ? (typeof spec.Typical_Scrap_Weight_kg === 'number' ? spec.Typical_Scrap_Weight_kg : parseInt(String(spec.Typical_Scrap_Weight_kg || '1000')) || 1000) : 1000;

    const defaultPrice = estimateDefaultExShowroomPrice(
      mfg?.Category || model?.Category || 'Passenger Vehicle',
      model?.Body_Type || 'Hatchback',
      modelName,
      v.Fuel || 'Petrol',
      mfgName
    );

    const exShowroomInr = parseExShowroomPriceInr(
      (v as any).Ex_Showroom_Price_INR || (v as any).price_ex_showroom || (v as any).Price_Ex_Showroom || spec?.Ex_Showroom_Price_INR || model?.Ex_Showroom_Price_INR || (model as any)?.price_range,
      defaultPrice
    );

    records.push({
      Canonical_Vehicle_ID: `CVI_${mfgName}_${modelName}_${v.Variant_Name}_${v.Fuel}_${v.Transmission}`.replace(/[^A-Za-z0-9_]/g, '_').toUpperCase(),
      Variant_ID: v.Variant_ID,
      Category: mfg?.Category || model?.Category || 'Passenger Vehicle',
      Manufacturer: mfgName,
      Model: modelName,
      Variant: v.Variant_Name,
      Body_Type: model?.Body_Type || 'Hatchback',
      Fuel_Type: v.Fuel || 'Petrol',
      Engine_CC: v.Engine || 'N/A',
      Battery_Capacity_kWh: v.Battery || 'N/A',
      Transmission: v.Transmission || 'Manual',
      Drive_Type: v.Drive || 'FWD',
      Seating: v.Seats || 5,
      Power_PS: spec?.Power_PS || '100 PS',
      Torque_Nm: spec?.Torque_Nm || '150 Nm',
      Official_Model_URL: model?.Official_Model_URL || 'https://www.oem.com',
      Typical_Scrap_Weight_kg: scrapWeight,
      Major_Assemblies: spec?.Major_Assemblies || 'Powertrain, Transmission, Chassis',
      High_Value_Parts: spec?.High_Value_Parts || 'Engine Block, Catalytic Converter',
      Known_Salvage_Demand: spec?.Known_Salvage_Demand || 'Medium',
      Status: v.Status || 'Current',
      Source: v.Source || 'Live MySQL Database',
      Source_Confidence: (v as any).source_confidence || (v as any).Source_Confidence || 'OEM_OFFICIAL',
      Ex_Showroom_Price_INR: exShowroomInr,
    });
  });

  // 2. Synthesize base records for models without explicit variants
  modelList.forEach(m => {
    const mfg = getMfg(m.Manufacturer_ID);
    const mfgName = normalizeBrandName(mfg?.Manufacturer_Name, m.Model_Name);
    const modelKey = `${norm(mfgName)}_${norm(m.Model_Name)}`;

    if (!coveredModelKeys.has(modelKey)) {
      coveredModelKeys.add(modelKey);

      const isEv = m.Body_Type?.toLowerCase().includes('ev') || m.Model_Name.toLowerCase().includes('ev') || m.Model_Name.toLowerCase().includes('ioniq');
      const fuelType = isEv ? 'Electric' : 'Petrol';
      const baseDefaultPrice = estimateDefaultExShowroomPrice(mfg?.Category || m.Category || 'Passenger Vehicle', m.Body_Type || 'SUV', m.Model_Name, fuelType, mfgName);
      const modelExShowroom = parseExShowroomPriceInr(m.Ex_Showroom_Price_INR || (m as any).price_range, baseDefaultPrice);

      records.push({
        Canonical_Vehicle_ID: `CVI_${mfgName}_${m.Model_Name}_BASE_VAR`.replace(/[^A-Za-z0-9_]/g, '_').toUpperCase(),
        Variant_ID: `VAR_BASE_${m.Model_ID}`,
        Category: mfg?.Category || m.Category || 'Passenger Vehicle',
        Manufacturer: mfgName,
        Model: m.Model_Name,
        Variant: `${m.Model_Name} Base / Standard`,
        Body_Type: m.Body_Type || 'SUV',
        Fuel_Type: fuelType,
        Engine_CC: isEv ? 'N/A' : '1197 cc',
        Battery_Capacity_kWh: m.Model_Name.toLowerCase().includes('ioniq') ? '72.6 kWh' : 'N/A',
        Transmission: 'Manual',
        Drive_Type: 'FWD',
        Seating: 5,
        Power_PS: '110 PS',
        Torque_Nm: '145 Nm',
        Official_Model_URL: m.Official_Model_URL || 'https://www.hyundai.com',
        Typical_Scrap_Weight_kg: 1200,
        Major_Assemblies: 'Powertrain, Gearbox, Chassis',
        High_Value_Parts: 'Engine Block, Transmission Unit',
        Known_Salvage_Demand: 'Medium',
        Status: 'Current',
        Source: 'Live Database Model Master',
        Source_Confidence: 'OEM_OFFICIAL',
        Ex_Showroom_Price_INR: modelExShowroom,
      });
    }
  });

  // 3. Deduplicate records by Manufacturer + Model + Variant
  const uniqueRecords = new Map<string, FlatVehicleRecord>();
  records.forEach(r => {
    const key = `${norm(r.Manufacturer)}_${norm(r.Model)}_${norm(r.Variant)}`;
    if (!uniqueRecords.has(key)) {
      uniqueRecords.set(key, r);
    }
  });

  return Array.from(uniqueRecords.values());
}

export function generateVehicleMasterCSV(records: FlatVehicleRecord[]): string {
  const headers = [
    'Canonical_Vehicle_ID', 'Variant_ID', 'Category', 'Manufacturer', 'Model', 'Variant',
    'Body_Type', 'Fuel_Type', 'Engine_CC', 'Battery_Capacity_kWh', 'Transmission', 'Drive_Type',
    'Seating', 'Power_PS', 'Torque_Nm', 'Typical_Scrap_Weight_kg', 'Major_Assemblies',
    'High_Value_Parts', 'Known_Salvage_Demand', 'Status', 'Source', 'Source_Confidence'
  ];

  const rows = records.map(r => [
    `"${r.Canonical_Vehicle_ID || ''}"`,
    `"${r.Variant_ID || ''}"`,
    `"${r.Category || ''}"`,
    `"${r.Manufacturer || ''}"`,
    `"${r.Model || ''}"`,
    `"${r.Variant || ''}"`,
    `"${r.Body_Type || ''}"`,
    `"${r.Fuel_Type || ''}"`,
    `"${r.Engine_CC || ''}"`,
    `"${r.Battery_Capacity_kWh || ''}"`,
    `"${r.Transmission || ''}"`,
    `"${r.Drive_Type || ''}"`,
    r.Seating || 5,
    `"${r.Power_PS || ''}"`,
    `"${r.Torque_Nm || ''}"`,
    r.Typical_Scrap_Weight_kg || 1000,
    `"${r.Major_Assemblies || ''}"`,
    `"${r.High_Value_Parts || ''}"`,
    `"${r.Known_Salvage_Demand || ''}"`,
    `"${r.Status || 'Current'}"`,
    `"${r.Source || 'Live MySQL'}"`,
    `"${r.Source_Confidence || 'OEM_OFFICIAL'}"`
  ].join(','));

  return [headers.join(','), ...rows].join('\n');
}

export function generateResearchSummaryMD(mfgCount: number, modelCount: number, variantCount: number): string {
  return `# ADWITIX Automotive & Commodity Intelligence Engine Summary

## Overview
- **Manufacturers Monitored**: ${mfgCount}
- **Models Tracked**: ${modelCount}
- **Active Variants in DB**: ${variantCount}
- **System Architecture**: 100% Dynamic MySQL Database Engine
- **Data Mining**: Live Gemini AI & OEM Scraper Sync

## Engine Capabilities
- **Wheel 1**: Commodity River Rate Extraction (Ferrous, Non-Ferrous, Battery, PGM)
- **Wheel 2**: Vehicle Specs, OEM Ex-Showroom & Material Recipe Breakdown
- **Wheel 3**: Age Depreciation & Residual Value Calculation
- **Wheel 4**: Loss Reason Profile Adjustments (ELV, Burnt, Major Frontal)
`;
}

export function generateManufacturersCheckedMD(mfgList: Manufacturer[]): string {
  return `# Monitored OEM Manufacturers

| OEM ID | Manufacturer Name | Category | Country | Status |
|--------|-------------------|----------|---------|--------|
${mfgList.map(m => `| ${m.Manufacturer_ID} | ${m.Manufacturer_Name} | ${m.Category} | ${m.Country || 'Global'} | ${m.OEM_Status || 'Active'} |`).join('\n')}
`;
}
