import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { FlatVehicleRecord } from '../types';

export type MarketCode = 'IN' | 'US' | 'DE' | 'JP' | 'UK' | 'VN' | 'CN' | 'GLOBAL';

export interface MarketMetadata {
  code: MarketCode;
  name: string;
  flag: string;
  countryName: string;
  currency: {
    symbol: string;
    code: string;
    rateToINR: number; // For conversion from INR baseline
    formattedRate: string;
  };
  regulatoryBody: string;
  homologationStandard: string;
  scrappagePolicy: string;
  description: string;
  popularOEMs: string[];
}

export const MARKETS: Record<MarketCode, MarketMetadata> = {
  IN: {
    code: 'IN',
    name: 'India Market',
    flag: '🇮🇳',
    countryName: 'India',
    currency: { symbol: '₹', code: 'INR', rateToINR: 1, formattedRate: '1 INR = 1.00 INR' },
    regulatoryBody: 'ARAI / ICAT / MoRTH',
    homologationStandard: 'BS6 Phase 2 / AIS-156 EV Safety / OBD-II',
    scrappagePolicy: 'MoRTH National Vehicle Scrappage Policy (RVSF)',
    description: 'Domestic & localized PV, CV, and 2W lineup with high CNG and EV penetration.',
    popularOEMs: ['Maruti Suzuki', 'Tata Motors', 'Mahindra', 'Hero MotoCorp', 'TVS Motor', 'Bajaj Auto', 'Ashok Leyland']
  },
  US: {
    code: 'US',
    name: 'North America (USA)',
    flag: '🇺🇸',
    countryName: 'USA',
    currency: { symbol: '$', code: 'USD', rateToINR: 83.5, formattedRate: '$1 USD = ₹83.50' },
    regulatoryBody: 'EPA / NHTSA / DOT',
    homologationStandard: 'FMVSS / EPA Tier 4 / CARB ZEV Mandate',
    scrappagePolicy: 'EPA Clean School Bus & Title 40 Automotive Recycling',
    description: 'High-power light trucks, heavy commercial rigs, performance EVs, and SUVs.',
    popularOEMs: ['Tesla', 'Ford', 'General Motors', 'Rivian', 'Freightliner', 'Lucid']
  },
  DE: {
    code: 'DE',
    name: 'Germany & Europe',
    flag: '🇩🇪',
    countryName: 'Germany',
    currency: { symbol: '€', code: 'EUR', rateToINR: 90.8, formattedRate: '€1 EUR = ₹90.80' },
    regulatoryBody: 'KBA / EU Commission / UNECE',
    homologationStandard: 'Euro 6d-ISC-FCM / Euro 7 / Euro NCAP 5-Star',
    scrappagePolicy: 'EU End-of-Life Vehicles Directive (2000/53/EC)',
    description: 'Precision luxury sedans, MEB/PPE electric platforms, and Euro 6 heavy haulers.',
    popularOEMs: ['BMW', 'Mercedes-Benz', 'Volkswagen', 'Porsche', 'Audi', 'Volvo']
  },
  JP: {
    code: 'JP',
    name: 'Japan & East Asia',
    flag: '🇯🇵',
    countryName: 'Japan',
    currency: { symbol: '¥', code: 'JPY', rateToINR: 0.56, formattedRate: '¥100 JPY = ₹56.00' },
    regulatoryBody: 'MLIT / JNCAP / JASO',
    homologationStandard: 'Post-2020 J-OBDII / WLTC Japan Mode',
    scrappagePolicy: 'Japan End-of-Life Vehicle Recycling Law (JARC)',
    description: 'Kei cars, hybrid efficiency technology, precision motorcycles, and reliability.',
    popularOEMs: ['Toyota', 'Honda', 'Nissan', 'Suzuki', 'Yamaha', 'Isuzu']
  },
  UK: {
    code: 'UK',
    name: 'United Kingdom',
    flag: '🇬🇧',
    countryName: 'UK',
    currency: { symbol: '£', code: 'GBP', rateToINR: 106.2, formattedRate: '£1 GBP = ₹106.20' },
    regulatoryBody: 'DVSA / VCA / Thatcham',
    homologationStandard: 'GB Type Approval / UKCA / Euro 6d',
    scrappagePolicy: 'TfL ULEZ Scrappage Scheme & UK ELV Regulations',
    description: 'Right-hand drive luxury, urban EV vans, high-yield commercial fleets.',
    popularOEMs: ['Jaguar Land Rover', 'Switch Mobility', 'Bentley', 'Aston Martin']
  },
  VN: {
    code: 'VN',
    name: 'Vietnam & ASEAN',
    flag: '🇻🇳',
    countryName: 'Vietnam',
    currency: { symbol: '₫', code: 'VND', rateToINR: 0.0033, formattedRate: '₫10,000 VND = ₹33.00' },
    regulatoryBody: 'Vietnam Register (VR) / MOT',
    homologationStandard: 'TCVN / Euro 5 ASEAN Standards',
    scrappagePolicy: 'ASEAN Green Mobility & E-Vehicle Transition Framework',
    description: 'Fast-growing EV entrants, electric two-wheelers, and regional ASEAN assembly.',
    popularOEMs: ['VinFast', 'Thaco Bus', 'Honda Vietnam', 'Yamaha Vietnam']
  },
  CN: {
    code: 'CN',
    name: 'China Market',
    flag: '🇨🇳',
    countryName: 'China',
    currency: { symbol: '¥', code: 'CNY', rateToINR: 11.5, formattedRate: '¥1 CNY = ₹11.50' },
    regulatoryBody: 'MIIT / CATARC / SAMR',
    homologationStandard: 'GB 18352.6 (China 6b) / C-NCAP / GB/T EV Charging',
    scrappagePolicy: 'MIIT National NEV Battery Recycling Traceability',
    description: 'Mass-scale NEV battery innovation, Cell-to-Body architecture, and high EV density.',
    popularOEMs: ['BYD', 'NIO', 'Xpeng', 'Geely', 'SAIC Motor']
  },
  GLOBAL: {
    code: 'GLOBAL',
    name: 'Global / All Markets',
    flag: '🌐',
    countryName: 'Global',
    currency: { symbol: '$', code: 'USD', rateToINR: 83.5, formattedRate: '$1 USD = ₹83.50' },
    regulatoryBody: 'UNECE / WP.29 / Global GTR',
    homologationStandard: 'Universal Global Homologation & ISO 26262',
    scrappagePolicy: 'Global Automotive Circular Economy Framework',
    description: 'Cross-border multi-market intelligence, all countries, and international OEMs.',
    popularOEMs: ['Global OEMs', 'Toyota', 'Tesla', 'Volkswagen', 'BYD', 'Hyundai']
  }
};

interface MarketContextType {
  selectedMarket: MarketCode;
  setSelectedMarket: (code: MarketCode) => void;
  activeMarket: MarketMetadata;
  allMarkets: MarketMetadata[];
  isStrictMarketFilter: boolean;
  setIsStrictMarketFilter: (strict: boolean) => void;
  filterRecordsByMarket: (records: FlatVehicleRecord[]) => FlatVehicleRecord[];
  isRecordInActiveMarket: (record: FlatVehicleRecord) => boolean;
  formatCurrency: (amountInINR: number) => string;
  convertCurrency: (amountInINR: number) => { amount: number; formatted: string; symbol: string; code: string };
}

const MarketContext = createContext<MarketContextType | undefined>(undefined);

const STORAGE_KEY = 'adwitix_selected_market_v1';
const STRICT_STORAGE_KEY = 'adwitix_strict_market_filter_v1';

export const MarketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedMarket, setSelectedMarketState] = useState<MarketCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && saved in MARKETS) {
        return saved as MarketCode;
      }
    } catch {
      // ignore
    }
    return 'IN'; // Default to India
  });

  const [isStrictMarketFilter, setIsStrictMarketFilterState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STRICT_STORAGE_KEY);
      if (saved !== null) {
        return saved === 'true';
      }
    } catch {
      // ignore
    }
    return false; // Default non-strict (shows all with active market highlighting unless toggled strict)
  });

  const setSelectedMarket = (code: MarketCode) => {
    setSelectedMarketState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore
    }
  };

  const setIsStrictMarketFilter = (strict: boolean) => {
    setIsStrictMarketFilterState(strict);
    try {
      localStorage.setItem(STRICT_STORAGE_KEY, String(strict));
    } catch {
      // ignore
    }
  };

  const activeMarket = useMemo(() => MARKETS[selectedMarket] || MARKETS.IN, [selectedMarket]);

  const allMarkets = useMemo(() => Object.values(MARKETS), []);

  const isRecordInActiveMarket = (record: FlatVehicleRecord): boolean => {
    if (selectedMarket === 'GLOBAL') return true;
    
    const country = (record.Source || '').toLowerCase() + ' ' + (record.Manufacturer || '').toLowerCase() + ' ' + (record.Model || '').toLowerCase();
    const activeCountry = activeMarket.countryName.toLowerCase();

    // Check direct matching or popular OEMs for market
    if (country.includes(activeCountry)) return true;
    if (activeMarket.popularOEMs.some(oem => record.Manufacturer.toLowerCase().includes(oem.toLowerCase()))) return true;

    // Special market keyword checks
    if (selectedMarket === 'IN' && (country.includes('india') || country.includes('maruti') || country.includes('tata') || country.includes('mahindra') || country.includes('bs6'))) return true;
    if (selectedMarket === 'US' && (country.includes('usa') || country.includes('america') || country.includes('tesla') || country.includes('ford'))) return true;
    if (selectedMarket === 'DE' && (country.includes('germany') || country.includes('europe') || country.includes('bmw') || country.includes('mercedes') || country.includes('volkswagen'))) return true;
    if (selectedMarket === 'JP' && (country.includes('japan') || country.includes('toyota') || country.includes('honda') || country.includes('nissan'))) return true;
    if (selectedMarket === 'UK' && (country.includes('uk') || country.includes('britain') || country.includes('jaguar') || country.includes('land rover'))) return true;
    if (selectedMarket === 'VN' && (country.includes('vietnam') || country.includes('vinfast'))) return true;
    if (selectedMarket === 'CN' && (country.includes('china') || country.includes('byd') || country.includes('nio'))) return true;

    return false;
  };

  const filterRecordsByMarket = (records: FlatVehicleRecord[]): FlatVehicleRecord[] => {
    if (selectedMarket === 'GLOBAL' || !isStrictMarketFilter) {
      return records;
    }
    return records.filter(isRecordInActiveMarket);
  };

  const convertCurrency = (amountInINR: number) => {
    const rate = activeMarket.currency.rateToINR;
    const amountInMarketCurr = amountInINR / (rate || 1);
    
    let formattedStr = '';
    if (activeMarket.code === 'VND') {
      formattedStr = `${activeMarket.currency.symbol}${Math.round(amountInMarketCurr).toLocaleString()}`;
    } else if (activeMarket.code === 'JPY') {
      formattedStr = `${activeMarket.currency.symbol}${Math.round(amountInMarketCurr).toLocaleString()}`;
    } else if (activeMarket.code === 'INR') {
      formattedStr = `${activeMarket.currency.symbol}${Math.round(amountInMarketCurr).toLocaleString('en-IN')}`;
    } else {
      formattedStr = `${activeMarket.currency.symbol}${amountInMarketCurr.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }

    return {
      amount: amountInMarketCurr,
      formatted: formattedStr,
      symbol: activeMarket.currency.symbol,
      code: activeMarket.currency.code
    };
  };

  const formatCurrency = (amountInINR: number): string => {
    return convertCurrency(amountInINR).formatted;
  };

  return (
    <MarketContext.Provider
      value={{
        selectedMarket,
        setSelectedMarket,
        activeMarket,
        allMarkets,
        isStrictMarketFilter,
        setIsStrictMarketFilter,
        filterRecordsByMarket,
        isRecordInActiveMarket,
        formatCurrency,
        convertCurrency
      }}
    >
      {children}
    </MarketContext.Provider>
  );
};

export const useMarket = (): MarketContextType => {
  const context = useContext(MarketContext);
  if (!context) {
    throw new Error('useMarket must be used within a MarketProvider');
  }
  return context;
};
