import React, { useState, useRef, useEffect } from 'react';
import { useMarket, MarketCode } from '../context/MarketContext';
import { Globe, ChevronDown, Check, ShieldCheck, Coins, Filter, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const MarketSelector: React.FC = () => {
  const {
    selectedMarket,
    setSelectedMarket,
    activeMarket,
    allMarkets,
    isStrictMarketFilter,
    setIsStrictMarketFilter,
  } = useMarket();

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Active Market Selector Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700/90 text-white text-xs px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl font-medium border border-blue-500/40 hover:border-blue-400 transition shadow-lg shadow-blue-950/40 group"
        id="global-market-selector-btn"
        title="Switch Global Automotive Market Context"
      >
        <div className="flex items-center gap-1.5">
          <span className="text-base leading-none">{activeMarket.flag}</span>
          <span className="font-bold text-blue-300">{activeMarket.code}</span>
          <span className="hidden xl:inline text-slate-300 border-l border-slate-700 pl-1.5 font-sans">
            {activeMarket.name.split(' ')[0]}
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-1 bg-blue-950/80 px-1.5 py-0.5 rounded text-[10px] text-blue-300 font-mono border border-blue-800/60">
          <span>{activeMarket.currency.symbol}</span>
          <span>{activeMarket.currency.code}</span>
        </div>

        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 group-hover:text-white transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 max-w-sm rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl shadow-black/80 z-50 overflow-hidden backdrop-blur-xl"
          >
            {/* Header */}
            <div className="bg-slate-950/80 px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-400 animate-pulse" />
                <div>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Global Market Context</h3>
                  <p className="text-[10px] text-slate-400">Re-configures Gemini Ingestion & Query Context</p>
                </div>
              </div>
              <span className="bg-blue-950 text-blue-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-800">
                8 Markets
              </span>
            </div>

            {/* Market List */}
            <div className="max-h-72 overflow-y-auto p-2 space-y-1 divide-y divide-slate-800/40">
              {allMarkets.map((m) => {
                const isSelected = m.code === selectedMarket;
                return (
                  <button
                    key={m.code}
                    onClick={() => {
                      setSelectedMarket(m.code);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl transition flex items-start gap-3 group ${
                      isSelected
                        ? 'bg-blue-950/80 border border-blue-500/50 text-white'
                        : 'hover:bg-slate-800/70 border border-transparent text-slate-300'
                    }`}
                  >
                    <span className="text-2xl mt-0.5">{m.flag}</span>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-white group-hover:text-blue-300 transition">
                            {m.name}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700">
                            {m.code}
                          </span>
                        </div>
                        {isSelected && (
                          <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800">
                            <Check className="w-3 h-3" />
                            Active
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                        <span className="flex items-center gap-0.5 text-amber-300 font-mono">
                          <Coins className="w-3 h-3" />
                          {m.currency.symbol} {m.currency.code}
                        </span>
                        <span>•</span>
                        <span className="truncate flex items-center gap-0.5 text-slate-400">
                          <ShieldCheck className="w-3 h-3 text-blue-400 shrink-0" />
                          {m.regulatoryBody}
                        </span>
                      </div>

                      <p className="text-[10px] text-slate-500 mt-0.5 truncate">{m.homologationStandard}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Strict Filter Toggle & Footer Notice */}
            <div className="bg-slate-950/90 px-4 py-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs text-slate-300">
                  <Filter className="w-3.5 h-3.5 text-blue-400" />
                  <span className="font-medium">Strict Market Filtering</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isStrictMarketFilter}
                    onChange={(e) => setIsStrictMarketFilter(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="flex items-start gap-1.5 text-[10px] text-slate-400 leading-tight">
                <Sparkles className="w-3 h-3 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  {isStrictMarketFilter
                    ? `Currently showing only vehicle records registered for ${activeMarket.name}.`
                    : `Highlighting records matching ${activeMarket.name} while showing global database.`}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
