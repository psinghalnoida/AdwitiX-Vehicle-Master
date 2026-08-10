import React from 'react';
import { Database, ShieldCheck, Download, Search, Sparkles, Layers, GitFork, Scale, FileText, PlusCircle, BrainCircuit, Lock, Unlock, UserCheck, Waves, Award, Activity } from 'lucide-react';
import { ActiveTab } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onOpenAddModal: () => void;
  oemCount: number;
  modelCount: number;
  variantCount: number;
  isAdminAuthenticated: boolean;
  onOpenAdminAuthModal: () => void;
  onOpenDiagnosticsModal: () => void;
  isFetchingData?: boolean;
  lastFetchTime?: Date | null;
  onTriggerFetch?: () => Promise<void>;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  onOpenAddModal,
  oemCount,
  modelCount,
  variantCount,
  isAdminAuthenticated,
  onOpenAdminAuthModal,
  onOpenDiagnosticsModal,
  isFetchingData = false,
  lastFetchTime,
  onTriggerFetch,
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
                  Universal Automotive Master Database (PV • CV • 2W • India 2026)
                </p>
              </div>
            </div>

            <button
              onClick={onOpenAddModal}
              className="md:hidden flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs px-3 py-1.5 rounded-lg font-medium transition shadow-sm"
              id="mobile-add-btn"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add</span>
            </button>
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
            <span className="text-slate-600">|</span>
            <div className="flex items-center space-x-1 text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Live API Connected</span>
            </div>
          </div>

          {/* Search & Actions */}
          <div className="flex items-center space-x-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Swift, Curvv, EV, AWD, Petrol..."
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

            <button
              onClick={onOpenAddModal}
              className="hidden md:flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs px-3.5 py-2 rounded-xl font-medium transition shadow-lg shadow-blue-600/20 border border-blue-400/30 shrink-0"
              id="desktop-add-btn"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add Record</span>
            </button>

            {/* System Diagnostics Modal Button */}
            <button
              onClick={onOpenDiagnosticsModal}
              className="flex items-center space-x-1.5 text-xs px-3 py-2 rounded-xl font-bold bg-slate-800 hover:bg-slate-700 border border-blue-500/40 text-blue-300 transition shrink-0 shadow-sm"
              id="header-diagnostics-btn"
              title="Verify MySQL Database Connection & Latency (103.25.128.136:3306)"
            >
              <Activity className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
              <span className="hidden sm:inline">DB Diagnostics</span>
            </button>

            {/* Admin Key Gate Button */}
            <button
              onClick={onOpenAdminAuthModal}
              className={`flex items-center space-x-1.5 text-xs px-3 py-2 rounded-xl font-bold transition border shrink-0 ${
                isAdminAuthenticated
                  ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300 hover:bg-emerald-900'
                  : 'bg-slate-800 hover:bg-slate-700 border-amber-500/40 text-amber-300'
              }`}
              title={isAdminAuthenticated ? 'Admin Piyush Singhal Authenticated' : 'Enter Admin mPIN (4148) for Manual Overrides'}
            >
              {isAdminAuthenticated ? (
                <>
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Piyush Singhal</span>
                  <span className="bg-emerald-900 text-emerald-200 text-[10px] px-1.5 py-0.2 rounded font-mono">mPIN: 4148</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Admin Lock</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center space-x-1 overflow-x-auto pb-2 pt-1 no-scrollbar border-t border-slate-800/80">
          <button
            onClick={() => setActiveTab('canonical_registry')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap border ${
              activeTab === 'canonical_registry'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-400 shadow-md shadow-blue-600/40'
                : 'bg-slate-800/90 border-slate-700 text-blue-300 hover:bg-slate-700 hover:text-white'
            }`}
            id="tab-canonical-registry"
          >
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Canonical Identity Registry</span>
            <span className="bg-blue-400 text-slate-950 text-[9px] font-black uppercase px-1.5 py-0.2 rounded-full font-mono">
              Core
            </span>
          </button>

          <button
            onClick={() => setActiveTab('assembly_master')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap border ${
              activeTab === 'assembly_master'
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-indigo-400 shadow-md shadow-indigo-600/40'
                : 'bg-slate-800/90 border-slate-700 text-indigo-300 hover:bg-slate-700 hover:text-white'
            }`}
            id="tab-assembly-master"
          >
            <Layers className="w-4 h-4 text-indigo-400" />
            <span>Assembly Master & RecoV Backbone</span>
            <span className="bg-indigo-400 text-slate-950 text-[9px] font-black uppercase px-1.5 py-0.2 rounded-full font-mono">
              RecoV
            </span>
          </button>

          <button
            onClick={() => setActiveTab('master_tables')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
              activeTab === 'master_tables'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            id="tab-master-tables"
          >
            <Layers className="w-4 h-4" />
            <span>Master Tables & Flat CSV</span>
          </button>

          <button
            onClick={() => setActiveTab('relational_schema')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
              activeTab === 'relational_schema'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            id="tab-relational-schema"
          >
            <GitFork className="w-4 h-4" />
            <span>Relational Schema</span>
          </button>

          <button
            onClick={() => setActiveTab('comparator')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
              activeTab === 'comparator'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            id="tab-comparator"
          >
            <Scale className="w-4 h-4" />
            <span>Variant Comparator</span>
          </button>

          <button
            onClick={() => setActiveTab('river_concoction')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
              activeTab === 'river_concoction'
                ? 'bg-gradient-to-r from-amber-600 to-emerald-600 text-white shadow-md shadow-amber-600/30'
                : 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-900/60 hover:text-white'
            }`}
            id="tab-river-concoction"
          >
            <Waves className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span>Market Intelligence & Concoction (External API)</span>
            <span className="bg-emerald-400 text-slate-950 text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded-full font-mono">
              Decoupled
            </span>
          </button>

          <button
            onClick={() => setActiveTab('public_query')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap border ${
              activeTab === 'public_query'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-400/50 shadow-md shadow-blue-600/40'
                : 'bg-slate-800/90 border-slate-700/80 text-blue-300 hover:bg-slate-700 hover:text-white'
            }`}
            id="tab-public-query"
          >
            <Award className="w-4 h-4 text-amber-400" />
            <span>Public Valuation Query & Certificate</span>
            <span className="bg-amber-400 text-slate-950 text-[9px] font-black uppercase px-1.5 py-0.2 rounded-full font-mono">
              Public
            </span>
          </button>

          <button
            onClick={() => setActiveTab('deliverables')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
              activeTab === 'deliverables'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            id="tab-deliverables"
          >
            <FileText className="w-4 h-4" />
            <span>Deliverables & Export</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
              activeTab === 'analytics'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            id="tab-analytics"
          >
            <Sparkles className="w-4 h-4" />
            <span>Intelligence Analytics</span>
          </button>

          <button
            onClick={() => setActiveTab('research_engine')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap relative ${
              activeTab === 'research_engine'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/40 ring-1 ring-blue-400/50'
                : 'bg-blue-950/40 border border-blue-500/30 text-blue-300 hover:bg-blue-900/60 hover:text-white'
            }`}
            id="tab-research-engine"
          >
            <BrainCircuit className="w-4 h-4 text-blue-400" />
            <span>Automated Research Engine</span>
            <span className="bg-amber-400 text-slate-950 text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded-full">
              AI
            </span>
          </button>

          <button
            onClick={() => setActiveTab('audit_ledger')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap border relative ${
              activeTab === 'audit_ledger'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-400 shadow-md shadow-blue-600/40'
                : 'bg-slate-800/90 border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white'
            }`}
            id="tab-audit-ledger"
          >
            <Activity className={`w-4 h-4 ${isFetchingData ? 'text-blue-400 animate-spin' : 'text-emerald-400'}`} />
            <span>Data & Sync Ledger</span>
            {isFetchingData ? (
              <span className="bg-blue-500 text-white text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded-full font-mono animate-pulse">
                Syncing
              </span>
            ) : (
              <span className="bg-emerald-500 text-slate-950 text-[9px] font-black uppercase px-1.5 py-0.2 rounded-full font-mono">
                Live
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
