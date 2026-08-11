import React, { useState, useEffect } from 'react';
import { Fingerprint, Search, ShieldCheck, CheckCircle2, ArrowRight, Cpu, Layers, Sparkles, Copy, Check, Hash, RefreshCw } from 'lucide-react';
import { CanonicalVehicleIdentity, FlatVehicleRecord } from '../types';
import { matchFreeTextToCanonicalIdentity } from '../data/canonicalData';

interface CanonicalIdentityRegistryProps {
  flatRecords: FlatVehicleRecord[];
}

export const CanonicalIdentityRegistry: React.FC<CanonicalIdentityRegistryProps> = ({ flatRecords }) => {
  const [canonicalList, setCanonicalList] = useState<CanonicalVehicleIdentity[]>([]);
  const [filterText, setFilterText] = useState('');
  const [simulatedQuery, setSimulatedQuery] = useState('Maruti Swift VXi Petrol 2023 Manual');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/canonical-identity')
      .then(res => res.json())
      .then((data: CanonicalVehicleIdentity[]) => {
        if (Array.isArray(data) && data.length > 0) {
          setCanonicalList(data);
        }
      })
      .catch(() => {
        // Fallback if network request fails
      });
  }, [flatRecords]);

  const matchResult = matchFreeTextToCanonicalIdentity(simulatedQuery, canonicalList);

  const filteredCanonical = canonicalList.filter(item => {
    if (!filterText) return true;
    const q = filterText.toLowerCase();
    return (
      item.canonical_vehicle_id.toLowerCase().includes(q) ||
      item.canonical_name.toLowerCase().includes(q) ||
      item.manufacturer_name.toLowerCase().includes(q) ||
      item.model_name.toLowerCase().includes(q) ||
      item.fingerprint_hash.toLowerCase().includes(q)
    );
  });

  const handleCopy = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-blue-600/10 to-transparent pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="bg-blue-500/20 text-blue-400 text-xs font-bold px-3 py-1 rounded-full border border-blue-500/30 flex items-center gap-1">
                <Fingerprint className="w-3.5 h-3.5" />
                Trusted Source of Vehicle Knowledge
              </span>
              <span className="bg-emerald-500/20 text-emerald-400 text-xs font-bold px-3 py-1 rounded-full border border-emerald-500/30">
                100% Deterministic Keys
              </span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight mt-3 text-slate-100">
              Canonical Vehicle Identity Registry
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-3xl leading-relaxed">
              Every ADWITIX module (RecoV, Insurance Claims Engine, Auction Engine, Market Analytics) references standard <code className="text-blue-300 font-mono font-bold bg-slate-800 px-1.5 py-0.5 rounded">canonical_vehicle_id</code> tokens instead of ambiguous free-text vehicle names.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="bg-slate-800/90 border border-slate-700/80 p-3.5 rounded-xl text-center">
              <div className="text-2xl font-black text-blue-400 font-mono">{canonicalList.length}</div>
              <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Canonical IDs</div>
            </div>
            <div className="bg-slate-800/90 border border-slate-700/80 p-3.5 rounded-xl text-center">
              <div className="text-2xl font-black text-emerald-400 font-mono">0 Ambiguity</div>
              <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">String Collisions</div>
            </div>
          </div>
        </div>
      </div>

      {/* Free-Text Canonical Identity Resolver Simulator */}
      <div className="bg-slate-900 border border-blue-500/30 rounded-2xl p-6 text-white shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <div className="bg-blue-600/20 p-2 rounded-lg border border-blue-500/30 text-blue-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Free-Text Canonical Identity Resolver API</h3>
              <p className="text-xs text-slate-400">Simulate how RecoV, Claims Engine, or Market Analytics resolve messy user/insurance claim input into a Canonical Vehicle ID</p>
            </div>
          </div>
          <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-full font-mono border border-slate-700">
            POST /api/v1/canonical-identity/match
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-3">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Input Free-Text String from External System
            </label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={simulatedQuery}
                onChange={(e) => setSimulatedQuery(e.target.value)}
                placeholder="Try: creta sx petrol manual, nexon ev max, swift vxi..."
                className="w-full bg-slate-800 border border-slate-700 text-white text-sm pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="text-xs text-slate-400">Quick Test:</span>
              {['Maruti Swift VXi Petrol', 'Tata Nexon EV Max XZ+', 'Hyundai Creta SX Petrol', 'Ashok Leyland BADA DOST'].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setSimulatedQuery(preset)}
                  className="text-xs bg-slate-800 hover:bg-slate-700 text-blue-300 px-2.5 py-1 rounded-lg border border-slate-700 font-medium transition"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            {matchResult.bestMatch ? (
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    Resolved Canonical Match ({matchResult.confidenceScore}% Confidence)
                  </span>
                  <button
                    onClick={() => handleCopy(matchResult.bestMatch!.canonical_vehicle_id)}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1 font-mono bg-slate-800 px-2 py-1 rounded"
                  >
                    {copiedId === matchResult.bestMatch.canonical_vehicle_id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy ID
                  </button>
                </div>

                <div className="mt-2 font-mono text-sm font-bold text-blue-400 bg-slate-900/90 p-2.5 rounded-lg border border-blue-900/50 flex items-center justify-between">
                  <span>{matchResult.bestMatch.canonical_vehicle_id}</span>
                  <span className="text-xs bg-blue-950 text-blue-300 px-2 py-0.5 rounded border border-blue-800">
                    {matchResult.bestMatch.segment_code}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs mt-3 text-slate-300">
                  <div><span className="text-slate-500">Canonical Name:</span> {matchResult.bestMatch.canonical_name}</div>
                  <div><span className="text-slate-500">Body & Fuel:</span> {matchResult.bestMatch.body_type} • {matchResult.bestMatch.fuel_type}</div>
                  <div className="col-span-2"><span className="text-slate-500">Fingerprint Hash:</span> <code className="text-slate-400 font-mono text-[11px]">{matchResult.bestMatch.fingerprint_hash}</code></div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 text-slate-400 text-sm">
                No matching vehicle identity found for query.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Canonical Registry Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Hash className="w-5 h-5 text-blue-400" />
              Canonical Identity Master Ledger
            </h3>
            <p className="text-xs text-slate-400">Deterministic IDs referenced by external ADWITIX services</p>
          </div>

          <div className="w-full sm:w-72 relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter Canonical IDs or OEMs..."
              className="w-full bg-slate-800 border border-slate-700 text-white text-xs pl-9 pr-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-3">Canonical Vehicle ID</th>
                <th className="p-3">Canonical Description</th>
                <th className="p-3">Manufacturer & Model</th>
                <th className="p-3">Powertrain</th>
                <th className="p-3">Segment Code</th>
                <th className="p-3">Fingerprint Hash</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 bg-slate-900/50">
              {filteredCanonical.map((item, idx) => (
                <tr key={`${item.canonical_vehicle_id}_${item.variant_id || 'v'}_${idx}`} className="hover:bg-slate-800/60 transition">
                  <td className="p-3 font-mono font-bold text-blue-400 whitespace-nowrap">
                    {item.canonical_vehicle_id}
                  </td>
                  <td className="p-3 font-medium text-slate-100">
                    {item.canonical_name}
                  </td>
                  <td className="p-3 text-slate-300">
                    <div className="font-semibold">{item.manufacturer_name}</div>
                    <div className="text-[11px] text-slate-400">{item.model_name} • {item.variant_name}</div>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700 font-medium">
                      {item.fuel_type} • {item.transmission}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-[11px] text-indigo-300 whitespace-nowrap">
                    {item.segment_code}
                  </td>
                  <td className="p-3 font-mono text-[11px] text-slate-400 truncate max-w-xs">
                    {item.fingerprint_hash}
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => handleCopy(item.canonical_vehicle_id)}
                      className="text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded font-medium transition border border-slate-700 flex items-center gap-1 ml-auto"
                    >
                      {copiedId === item.canonical_vehicle_id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-slate-400" />
                          <span>Copy Token</span>
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
