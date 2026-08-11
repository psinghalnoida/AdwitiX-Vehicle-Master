import React from 'react';
import { Database, ShieldCheck, Search, Sparkles, Lock, UserCheck, Award, BrainCircuit } from 'lucide-react';
import { ActiveTab } from '../types';
import { MarketSelector } from './MarketSelector';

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
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between py-3 gap-3">
          
          {/* Brand & Badge */}
          <div className="flex items-center space-x-3 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-2.5 rounded-xl shadow-lg shadow-blue-500/20 border border-blue-400/30">
                <Database className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-300">
                    ADWITIX
                  </h1>
                  <span className="bg-blue-950 text-blue-300 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-blue-800/60 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-blue-400" />
                    Vehicle Intelligence
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium">
                  Universal Automotive Master Database
                </p>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="hidden lg:flex items-center space-x-4 text-xs bg-slate-800/80 px-4 py-2 rounded-xl border border-slate-700/60">
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-400">OEMs:</span>
              <span className="font-bold text-white bg-slate-700 px-1.5 py-0.5 rounded">{oemCount}</span>
            </div>
            <span className="text-slate-600">|</span>
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-400">Models:</span>
              <span className="font-bold text-blue-400 bg-slate-700 px-1.5 py-0.5 rounded">{modelCount}</span>
            </div>
            <span className="text-slate-600">|</span>
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-400">Variants:</span>
              <span className="font-bold text-emerald-400 bg-slate-700 px-1.5 py-0.5 rounded">{variantCount}</span>
            </div>
          </div>

          {/* Search, Market Context & Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
            <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
              {/* Global Market Selector */}
              <MarketSelector />
            </div>

            <div className="relative flex-1 w-full md:w-56">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Swift, Curvv, EV, AWD..."
                className="w-full bg-slate-800/90 border border-slate-700 text-slate-100 text-xs pl-9 pr-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-slate-400 transition"
                id="global-search-input"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Single Admin Portal Unlock Action */}
            <div className="flex items-center gap-2 shrink-0 justify-end">
              <button
                onClick={() => {
                  if (!isAdminAuthenticated) {
                    onOpenAdminAuthModal();
                  } else {
                    if (activeTab === 'public_query' || activeTab === 'river_concoction') {
                      setActiveTab('canonical_registry');
                    } else {
                      setActiveTab('public_query');
                    }
                  }
                }}
                className={`flex items-center space-x-1.5 text-xs px-3.5 py-2 rounded-xl font-bold transition border shrink-0 ${
                  isAdminAuthenticated
                    ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300 hover:bg-emerald-900 shadow-md'
                    : 'bg-amber-950/90 border-amber-500/50 text-amber-300 hover:bg-amber-900 shadow-md'
                }`}
                title={isAdminAuthenticated ? 'Admin Authenticated (Click to toggle Admin Screen)' : 'Admin Portal Access'}
                id="single-admin-portal-btn"
              >
                {isAdminAuthenticated ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Admin Screen</span>
                    <span className="bg-emerald-900 text-emerald-200 text-[10px] px-1.5 py-0.5 rounded font-mono">
                      UNLOCKED
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Admin Portal</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Public Front-End Navigation Tabs */}
        <div className="flex items-center justify-between overflow-x-auto pb-2 pt-1.5 no-scrollbar border-t border-slate-800/80 snap-x touch-pan-x">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setActiveTab('public_query')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap border ${
                activeTab === 'public_query'
                  ? 'bg-blue-600 text-white border-blue-400 shadow-md shadow-blue-500/20'
                  : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
              id="tab-public-query"
            >
              <Award className="w-4 h-4 text-amber-400" />
              <span>Public Valuation Query</span>
            </button>

            <button
              onClick={() => setActiveTab('research_engine')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap border ${
                activeTab === 'research_engine'
                  ? 'bg-blue-600 text-white border-blue-400 shadow-md shadow-blue-500/20'
                  : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
              id="tab-research-engine"
            >
              <BrainCircuit className="w-4 h-4 text-purple-400" />
              <span>Automated Research Engine</span>
            </button>

            <button
              onClick={() => setActiveTab('river_concoction')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap border ${
                activeTab === 'river_concoction'
                  ? 'bg-blue-600 text-white border-blue-400 shadow-md shadow-blue-500/20'
                  : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
              id="tab-river-concoction"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Intelligence Analysis</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

