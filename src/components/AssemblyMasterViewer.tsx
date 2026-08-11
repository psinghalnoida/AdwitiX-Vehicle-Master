import React, { useState, useEffect } from 'react';
import { Layers, ChevronRight, Cpu, ShieldCheck, FileCheck, Search, Database, Box, Check, Copy } from 'lucide-react';
import { AssemblyMaster, FlatVehicleRecord } from '../types';

interface AssemblyMasterViewerProps {
  flatRecords: FlatVehicleRecord[];
}

export const AssemblyMasterViewer: React.FC<AssemblyMasterViewerProps> = ({ flatRecords }) => {
  const [assemblies, setAssemblies] = useState<AssemblyMaster[]>([]);
  const [selectedAssembly, setSelectedAssembly] = useState<string>('ASM-POWERTRAIN');
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [variantBreakdown, setVariantBreakdown] = useState<any>(null);
  const [copiedRule, setCopiedRule] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/assemblies')
      .then(res => res.json())
      .then((data: AssemblyMaster[]) => {
        if (Array.isArray(data) && data.length > 0) {
          setAssemblies(data);
        }
      })
      .catch(() => {
        // Fallback handled smoothly
      });
  }, []);

  useEffect(() => {
    if (flatRecords.length > 0 && !selectedVariantId) {
      const defaultVar = flatRecords[0]?.Variant_ID || '';
      setSelectedVariantId(defaultVar);
    }
  }, [flatRecords, selectedVariantId]);

  useEffect(() => {
    if (selectedVariantId) {
      fetch(`/api/v1/assemblies/variant/${selectedVariantId}`)
        .then(res => res.json())
        .then(data => setVariantBreakdown(data))
        .catch(() => {});
    }
  }, [selectedVariantId]);

  const activeAssemblyObj = assemblies.find(a => a.assembly_id === selectedAssembly) || assemblies[0];

  const handleCopyRule = (rule: string) => {
    navigator.clipboard.writeText(rule);
    setCopiedRule(rule);
    setTimeout(() => setCopiedRule(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white relative overflow-hidden shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="bg-indigo-500/20 text-indigo-400 text-xs font-bold px-3 py-1 rounded-full border border-indigo-500/30 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" />
                Evidence Backbone for RecoV Engine
              </span>
              <span className="bg-blue-500/20 text-blue-400 text-xs font-bold px-3 py-1 rounded-full border border-blue-500/30">
                Hierarchical Sub-Assembly Breakdown
              </span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight mt-3 text-slate-100">
              Assembly Master & Evidence Rules
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-3xl leading-relaxed">
              Hierarchical breakdown of major vehicle assemblies, sub-assemblies, material compositions, and physical verification rules. This serves as the core backbone for RecoV's salvage evidence verification engine.
            </p>
          </div>

          <div className="bg-slate-800/90 border border-slate-700 p-4 rounded-xl shrink-0 text-right">
            <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">RecoV API Endpoint</div>
            <div className="font-mono text-sm text-indigo-300 font-bold mt-1">GET /api/v1/assemblies</div>
            <div className="text-[11px] text-emerald-400 font-medium mt-1">7 Major Assemblies • 15 Sub-Assemblies</div>
          </div>
        </div>
      </div>

      {/* Assembly Hierarchical Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Major Assemblies Selector Column */}
        <div className="lg:col-span-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider px-1">
            Major Assemblies ({assemblies.length})
          </h3>

          <div className="space-y-2">
            {assemblies.map((asm) => {
              const isSelected = asm.assembly_id === selectedAssembly;
              return (
                <button
                  key={asm.assembly_id}
                  onClick={() => setSelectedAssembly(asm.assembly_id)}
                  className={`w-full text-left p-4 rounded-xl border transition flex items-start justify-between ${
                    isSelected
                      ? 'bg-blue-900/40 border-blue-500/80 text-white shadow-lg ring-1 ring-blue-500/50'
                      : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-[11px] bg-slate-800 text-blue-300 px-2 py-0.5 rounded border border-slate-700">
                        {asm.assembly_code}
                      </span>
                      <span className="text-xs font-bold text-slate-100">{asm.assembly_name}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2">{asm.description}</p>
                    <div className="flex items-center space-x-2 pt-1 text-[11px] text-slate-400">
                      <span>Category: <strong className="text-slate-200">{asm.category}</strong></span>
                      <span>•</span>
                      <span>Sub-assemblies: <strong className="text-blue-400">{asm.sub_assemblies?.length || 0}</strong></span>
                    </div>
                  </div>
                  <ChevronRight className={`w-5 h-5 shrink-0 transition ${isSelected ? 'text-blue-400 translate-x-1' : 'text-slate-600'}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Assembly Sub-Assemblies Detail Panel */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white space-y-6 shadow-xl">
          {activeAssemblyObj ? (
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs bg-blue-950 text-blue-300 px-2.5 py-1 rounded border border-blue-800 font-bold">
                      {activeAssemblyObj.assembly_id}
                    </span>
                    <span className="text-xs bg-slate-800 text-slate-300 px-2.5 py-1 rounded border border-slate-700">
                      Category: {activeAssemblyObj.category}
                    </span>
                    <span className="text-xs bg-amber-500/20 text-amber-400 px-2.5 py-1 rounded border border-amber-500/30 font-semibold">
                      Criticality: {activeAssemblyObj.criticality}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-white mt-2">{activeAssemblyObj.assembly_name}</h3>
                  <p className="text-xs text-slate-300 mt-1">{activeAssemblyObj.description}</p>
                </div>
              </div>

              {/* Sub-Assemblies List */}
              <div className="mt-6 space-y-4">
                <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <Box className="w-4 h-4 text-indigo-400" />
                  Hierarchical Sub-Assemblies & RecoV Evidence Verification Rules
                </h4>

                <div className="space-y-4">
                  {activeAssemblyObj.sub_assemblies?.map((sub) => (
                    <div key={sub.sub_assembly_id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-xs text-indigo-300 font-bold bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800/50">
                            {sub.sub_assembly_code}
                          </span>
                          <h5 className="text-sm font-bold text-slate-100">{sub.sub_assembly_name}</h5>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs bg-slate-900 text-slate-300 px-2.5 py-0.5 rounded border border-slate-800">
                            Salvage Factor: <strong className="text-emerald-400">{sub.salvage_factor}x</strong>
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                          <span className="text-slate-400 font-medium block">Material Composition:</span>
                          <span className="text-slate-200 font-semibold">{sub.material_composition}</span>
                        </div>
                        <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                          <span className="text-slate-400 font-medium block">Evidence Type:</span>
                          <span className="text-slate-200 font-semibold">{sub.evidence_type}</span>
                        </div>
                      </div>

                      {/* RecoV Evidence Engine Verification Rule */}
                      <div className="bg-indigo-950/30 border border-indigo-500/30 rounded-lg p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                            RecoV Evidence Engine Verification Rule
                          </span>
                          <button
                            onClick={() => handleCopyRule(sub.evidence_verification_rule)}
                            className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 font-mono bg-slate-900 px-2 py-0.5 rounded border border-slate-800"
                          >
                            {copiedRule === sub.evidence_verification_rule ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            Copy Rule
                          </button>
                        </div>
                        <p className="text-xs text-slate-300 italic font-mono">
                          "{sub.evidence_verification_rule}"
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400">Select an assembly to view hierarchical details</div>
          )}
        </div>
      </div>

      {/* Variant Assembly Breakdown Tool */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-emerald-400" />
              Variant-Specific Assembly Breakdown API Consumer Tool
            </h3>
            <p className="text-xs text-slate-400">Select any vehicle variant to test how RecoV fetches its specific tailored assembly breakdown</p>
          </div>

          <div className="w-full sm:w-80">
            <select
              value={selectedVariantId}
              onChange={(e) => setSelectedVariantId(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 text-slate-100 text-xs rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              {flatRecords.map((r) => (
                <option key={r.Variant_ID} value={r.Variant_ID}>
                  {r.Manufacturer} {r.Model} {r.Variant} ({r.Fuel_Type})
                </option>
              ))}
            </select>
          </div>
        </div>

        {variantBreakdown && (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between font-mono text-xs border-b border-slate-800 pb-2">
              <span className="text-emerald-400 font-bold">{variantBreakdown.vehicle_summary}</span>
              <span className="text-blue-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                Canonical Token: {variantBreakdown.canonical_id}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {variantBreakdown.assemblies?.map((asm: any) => (
                <div key={asm.assembly_id} className="bg-slate-900/90 border border-slate-800 p-3 rounded-lg text-xs space-y-1">
                  <div className="font-bold text-slate-200">{asm.assembly_name}</div>
                  <div className="text-[11px] text-slate-400">{asm.category}</div>
                  <div className="text-[11px] text-blue-400 font-mono mt-1">
                    Sub-Assemblies: {asm.sub_assemblies.map((s: any) => s.sub_assembly_name).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
