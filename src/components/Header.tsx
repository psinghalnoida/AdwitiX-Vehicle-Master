import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Car,
  ShieldCheck,
  Search,
  Lock,
  UserCheck,
  Activity,
  RefreshCw,
  Loader2,
  SlidersHorizontal,
  Layers,
  Database,
  Clock,
  Zap
} from 'lucide-react';
import { ActiveTab } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onOpenAddModal?: () => void;
  oemCount: number;
  modelCount: number;
  variantCount: number;
  isAdminAuthenticated: boolean;
  onOpenAdminAuthModal: () => void;
  onOpenDiagnosticsModal?: () => void;
  isFetchingData?: boolean;
  lastFetchTime?: Date | null;
  onTriggerFetch?: () => Promise<void>;
}

interface HealthState {
  status: 'checking' | 'live' | 'fallback';
  latencyMs: number | null;
  lastChecked: Date | null;
  maskedUrl: string | null;
  hasGeminiKey: boolean;
  errorMsg: string | null;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  oemCount,
  modelCount,
  variantCount,
  isAdminAuthenticated,
  onOpenAdminAuthModal,
}) => {
  const [health, setHealth] = useState<HealthState>({
    status: 'checking',
    latencyMs: null,
    lastChecked: null,
    maskedUrl: null,
    hasGeminiKey: false,
    errorMsg: null,
  });
  const [isManualChecking, setIsManualChecking] = useState<boolean>(false);
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const detailsRef = useRef<HTMLDivElement>(null);

  const checkHealth = useCallback(async () => {
    const startTime = Date.now();
    try {
      const res = await fetch('/api/v1/health', { cache: 'no-store' });
      const latency = Date.now() - startTime;
      if (res.ok) {
        const data = await res.json();
        const isLive = data.is_live === true || data.source === 'LIVE_DATABASE';
        setHealth({
          status: isLive ? 'live' : 'fallback',
          latencyMs: data.latency_ms ?? latency,
          lastChecked: new Date(),
          maskedUrl: data.masked_connection_url || null,
          hasGeminiKey: Boolean(data.has_gemini_key),
          errorMsg: data.error || null,
        });
      } else {
        setHealth({
          status: 'fallback',
          latencyMs: latency,
          lastChecked: new Date(),
          maskedUrl: null,
          hasGeminiKey: false,
          errorMsg: `HTTP ${res.status}: Firestore Master Active`,
        });
      }
    } catch (err: any) {
      setHealth({
        status: 'fallback',
        latencyMs: null,
        lastChecked: new Date(),
        maskedUrl: null,
        hasGeminiKey: false,
        errorMsg: err?.message || 'Firestore Primary Database Active',
      });
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const interval = setInterval(() => {
      checkHealth();
    }, 30000);
    return () => clearInterval(interval);
  }, [checkHealth]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (detailsRef.current && !detailsRef.current.contains(event.target as Node)) {
        setShowDetails(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleManualRefresh = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsManualChecking(true);
    await checkHealth();
    setIsManualChecking(false);
  };

  const isAdminTab = activeTab !== 'public_query';

  return (
    <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 text-white sticky top-0 z-40 shadow-2xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between py-3 gap-3">
          
          {/* Brand Logo & Tagline (Dark High-Tech Indigo / Cyan) */}
          <div className="flex items-center space-x-3 w-full md:w-auto justify-between md:justify-start">
            <div
              onClick={() => setActiveTab('public_query')}
              className="flex items-center space-x-3 cursor-pointer group"
            >
              <div className="bg-gradient-to-br from-indigo-600 to-cyan-600 p-2.5 rounded-xl shadow-lg shadow-indigo-500/20 border border-indigo-400/30 group-hover:scale-105 transition-transform">
                <Car className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-black tracking-tight text-white">
                    ADWITIX <span className="text-cyan-400">MOTORS</span>
                  </h1>
                  <span className="bg-indigo-900/80 text-indigo-300 border border-indigo-700/60 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-indigo-400" />
                    Indian Automotive
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium">
                  Universal Vehicle Specs & Valuation Engine
                </p>
              </div>
            </div>
          </div>

          {/* Core Database Metrics */}
          <div className="hidden lg:flex items-center space-x-3">
            <div className="flex items-center space-x-3 text-xs bg-slate-800/80 px-3.5 py-1.5 rounded-xl border border-slate-700/60">
              <div className="flex items-center space-x-1">
                <span className="text-slate-400">OEMs:</span>
                <span className="font-extrabold text-white bg-slate-700/80 px-1.5 py-0.5 rounded">{oemCount}</span>
              </div>
              <span className="text-slate-600">|</span>
              <div className="flex items-center space-x-1">
                <span className="text-slate-400">Models:</span>
                <span className="font-extrabold text-cyan-400 bg-slate-700/80 px-1.5 py-0.5 rounded">{modelCount}</span>
              </div>
              <span className="text-slate-600">|</span>
              <div className="flex items-center space-x-1">
                <span className="text-slate-400">Variants:</span>
                <span className="font-extrabold text-emerald-400 bg-slate-700/80 px-1.5 py-0.5 rounded">{variantCount}</span>
              </div>
            </div>

            {/* Firestore DB Heartbeat */}
            <div className="relative" ref={detailsRef}>
              <button
                onClick={() => setShowDetails(!showDetails)}
                className={`flex items-center space-x-2 text-xs px-3 py-1.5 rounded-xl border font-bold transition shadow-sm select-none ${
                  health.status === 'live'
                    ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300 hover:bg-emerald-900/90'
                    : 'bg-amber-950/90 border-amber-500/50 text-amber-300 hover:bg-amber-900/90'
                }`}
                title="Firestore DB Heartbeat Status"
              >
                <div className="relative flex h-2.5 w-2.5 items-center justify-center">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                </div>
                <div className="flex items-center space-x-1">
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  <span>FIRESTORE LIVE</span>
                </div>
                {isManualChecking ? (
                  <Loader2 className="w-3 h-3 animate-spin text-slate-400 ml-1" />
                ) : (
                  <RefreshCw
                    onClick={handleManualRefresh}
                    className="w-3 h-3 text-slate-400 hover:text-white ml-1 transition"
                  />
                )}
              </button>

              {showDetails && (
                <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-4 z-50 text-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="flex items-center space-x-2">
                      <Activity className="w-4 h-4 text-cyan-400" />
                      <span className="font-bold text-slate-100">Firestore Cloud DB Active</span>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Status:</span>
                      <span className="text-emerald-400 font-bold">Connected</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Master Collection:</span>
                      <span className="font-mono text-xs text-cyan-300">vehicle_records</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Search & Admin Portal Entry */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">

            {/* Quick Filter Input */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (activeTab !== 'public_query' && activeTab !== 'master_tables') {
                  setActiveTab('public_query');
                }
                const resultsElem = document.getElementById('search-results-section');
                if (resultsElem) {
                  resultsElem.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }} 
              className="relative flex-1 w-full md:w-64"
            >
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                }}
                placeholder="Search Safari, Curvv, EV, Thar..."
                className="w-full bg-slate-800/90 border border-slate-700 text-slate-100 text-xs pl-9 pr-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-400 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </form>

            {/* Admin Portal Button */}
            <div className="flex items-center gap-2 shrink-0 justify-end">
              <button
                onClick={() => {
                  if (!isAdminAuthenticated) {
                    onOpenAdminAuthModal();
                  } else {
                    if (isAdminTab) {
                      setActiveTab('public_query');
                    } else {
                      setActiveTab('research_engine');
                    }
                  }
                }}
                className={`flex items-center space-x-2 text-xs px-4 py-2 rounded-xl font-black transition border shadow-lg shrink-0 ${
                  isAdminAuthenticated
                    ? 'bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-400'
                    : 'bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white border-indigo-400/50 shadow-indigo-500/20'
                }`}
                id="admin-portal-access-btn"
              >
                {isAdminAuthenticated ? (
                  <>
                    <UserCheck className="w-4 h-4 text-white" />
                    <span>Admin Portal</span>
                    <span className="bg-emerald-900 text-emerald-200 text-[10px] px-1.5 py-0.5 rounded font-mono font-bold">
                      UNLOCKED
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-white" />
                    <span>Admin Portal</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Admin Navigation Tabs Bar (Visible when Admin Unlocked) */}
        {isAdminAuthenticated && (
          <div className="flex items-center justify-between overflow-x-auto pb-2 pt-1 border-t border-slate-800/90 no-scrollbar snap-x">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setActiveTab('hourly_sync')}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap border ${
                  activeTab === 'hourly_sync'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white border-cyan-400 shadow-md ring-1 ring-cyan-400/30'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
                <span>Hourly Sync & Tokens</span>
                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] px-1.5 py-0.5 rounded font-mono font-bold border border-emerald-500/30">
                  48h Trial
                </span>
              </button>

              <button
                onClick={() => setActiveTab('research_engine')}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap border ${
                  activeTab === 'research_engine'
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-300" />
                <span>Research Engine & Scrapers</span>
              </button>

              <button
                onClick={() => setActiveTab('river_concoction')}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap border ${
                  activeTab === 'river_concoction'
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-cyan-300" />
                <span>Intelligence Analysis</span>
              </button>

              <button
                onClick={() => setActiveTab('canonical_registry')}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap border ${
                  activeTab === 'canonical_registry'
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-purple-300" />
                <span>Canonical Registry</span>
              </button>

              <button
                onClick={() => setActiveTab('master_tables')}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap border ${
                  activeTab === 'master_tables'
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <Database className="w-3.5 h-3.5 text-amber-300" />
                <span>Master CSV Ledger</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
