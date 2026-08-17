import React, { useState } from 'react';
import { Manufacturer, VehicleModel, Variant, Specification, VehicleImage } from '../types';
import { GitFork, ArrowRight, Layers, Database, Key, Building2, Car, SlidersHorizontal, Image as ImageIcon, CheckCircle2 } from 'lucide-react';

interface RelationalSchemaProps {
  manufacturers: Manufacturer[];
  models: VehicleModel[];
  variants: Variant[];
  specifications: Specification[];
  images: VehicleImage[];
}

export const RelationalSchema: React.FC<RelationalSchemaProps> = ({
  manufacturers,
  models,
  variants,
  specifications,
  images,
}) => {
  const [selectedMfgId, setSelectedMfgId] = useState<string>(manufacturers[0]?.Manufacturer_ID || 'MFG001');

  const activeMfg = manufacturers.find(m => m.Manufacturer_ID === selectedMfgId) || manufacturers[0];
  const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  
  const mfgModels = models.filter(m => {
    if (m.Manufacturer_ID === selectedMfgId) return true;
    if (activeMfg && activeMfg.Manufacturer_Name) {
      const mfgById = manufacturers.find(x => x.Manufacturer_ID === m.Manufacturer_ID);
      if (mfgById && norm(mfgById.Manufacturer_Name) === norm(activeMfg.Manufacturer_Name)) {
        return true;
      }
    }
    return false;
  });

  const [selectedModelId, setSelectedModelId] = useState<string>(mfgModels[0]?.Model_ID || 'MOD001');

  // Handle mfg selection change
  const handleMfgSelect = (mfgId: string) => {
    setSelectedMfgId(mfgId);
    const firstModel = models.find(m => m.Manufacturer_ID === mfgId);
    if (firstModel) setSelectedModelId(firstModel.Model_ID);
  };

  const activeModel = models.find(m => m.Model_ID === selectedModelId) || mfgModels[0];
  const modelVariants = variants.filter(v => v.Model_ID === selectedModelId);

  return (
    <div className="space-y-6">
      
      {/* Overview Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <GitFork className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg font-bold text-white">ADWITIX Relational Entity Topology</h2>
            </div>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Canonical hierarchy mapping Primary Keys (<span className="text-blue-400 font-mono font-bold">PK</span>) and Foreign Keys (<span className="text-emerald-400 font-mono font-bold">FK</span>) from Manufacturer to Models, Variants, Powertrains, Specifications, and Media.
            </p>
          </div>
          <span className="bg-indigo-900/60 border border-indigo-700/60 text-indigo-200 text-xs px-3 py-1.5 rounded-xl font-mono font-semibold">
            5 Master Relational Tables
          </span>
        </div>
      </div>

      {/* Relational Schema Architecture Diagram */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Database className="w-4 h-4 text-blue-400" />
          Interactive Hierarchy Drilldown
        </h3>

        {/* Step 1: Select Manufacturer */}
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-2">Step 1: Select Manufacturer Entity (Manufacturer_ID)</label>
          <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
            {manufacturers.map(mfg => (
              <button
                key={mfg.Manufacturer_ID}
                onClick={() => handleMfgSelect(mfg.Manufacturer_ID)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium transition whitespace-nowrap flex items-center space-x-2 ${
                  selectedMfgId === mfg.Manufacturer_ID
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 ring-2 ring-blue-400'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>{mfg.Manufacturer_Name}</span>
                <span className="text-[10px] bg-slate-950/40 px-1.5 py-0.5 rounded font-mono">{mfg.Manufacturer_ID}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Relational Cascade Display */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 border-t border-slate-800 pt-6">
          
          {/* Node 1: Manufacturer Entity */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2 text-blue-400 font-bold text-sm">
                <Building2 className="w-4 h-4" />
                <span>Manufacturer Entity</span>
              </div>
              <span className="text-[10px] font-mono bg-blue-950 text-blue-300 px-2 py-0.5 rounded border border-blue-800">
                PK: {activeMfg.Manufacturer_ID}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-400">Manufacturer_Name:</span>
                <span className="font-bold text-white">{activeMfg.Manufacturer_Name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-400">Country:</span>
                <span className="text-slate-200">{activeMfg.Country}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Official Portal:</span>
                <a href={activeMfg.Website} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline font-mono truncate max-w-[150px]">
                  {activeMfg.Website}
                </a>
              </div>
            </div>
          </div>

          {/* Node 2: Models Entity */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                <Car className="w-4 h-4" />
                <span>Models Entity ({mfgModels.length})</span>
              </div>
              <span className="text-[10px] font-mono bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded border border-emerald-800">
                FK: {activeMfg.Manufacturer_ID}
              </span>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {mfgModels.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No models added for this OEM.</p>
              ) : (
                mfgModels.map(mod => (
                  <button
                    key={mod.Model_ID}
                    onClick={() => setSelectedModelId(mod.Model_ID)}
                    className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between text-xs ${
                      selectedModelId === mod.Model_ID
                        ? 'bg-emerald-950/50 border-emerald-500 text-white font-semibold'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-slate-100">{mod.Model_Name}</div>
                      <div className="text-[10px] text-slate-400">{mod.Body_Type} • Launched {mod.Launch_Date}</div>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400 bg-slate-950 px-1.5 py-0.5 rounded">{mod.Model_ID}</span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Node 3: Variants & Specification Linked Entities */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2 text-purple-400 font-bold text-sm">
                <SlidersHorizontal className="w-4 h-4" />
                <span>Variants & Specs ({modelVariants.length})</span>
              </div>
              <span className="text-[10px] font-mono bg-purple-950 text-purple-300 px-2 py-0.5 rounded border border-purple-800">
                FK: {activeModel?.Model_ID || 'N/A'}
              </span>
            </div>

            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {modelVariants.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No variants added for this model.</p>
              ) : (
                modelVariants.map((v, idx) => {
                  const spec = specifications.find(s => s.Variant_ID === v.Variant_ID);
                  return (
                    <div key={`${v.Variant_ID}_${idx}`} className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-white">{v.Variant_Name}</span>
                        <span className="text-[10px] font-mono text-purple-300 bg-slate-950 px-1.5 py-0.5 rounded">{v.Variant_ID}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 text-[10px]">
                        <span className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">{v.Fuel}</span>
                        <span className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">{v.Transmission}</span>
                        <span className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">{v.Drive}</span>
                        <span className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">{v.Seats} Seats</span>
                      </div>
                      {spec && (
                        <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800 space-y-1">
                          <div className="flex justify-between">
                            <span>Power: {spec.Power_PS} PS</span>
                            <span>Torque: {spec.Torque_Nm} Nm</span>
                          </div>
                          <div className="text-[10px] text-amber-300 font-mono truncate">
                            Engine: {spec.Engine_Type || 'N/A'} • {spec.Airbags_Count ?? 0} Airbag(s)
                          </div>
                          <div className="text-[9px] text-slate-400 truncate">
                            Salvage: {spec.Known_Salvage_Demand || 'Standard Scrap'} ({spec.Typical_Scrap_Weight_kg || 'N/A'} kg)
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* Foreign Key Mapping Legend */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-1 font-mono">
          <p className="text-slate-200 font-bold font-sans">ADWITIX Relational Foreign Key Integrity Map:</p>
          <p>• <span className="text-emerald-400">Model.Manufacturer_ID</span> ➔ References <span className="text-blue-400">Manufacturer.Manufacturer_ID</span></p>
          <p>• <span className="text-purple-400">Variant.Model_ID</span> ➔ References <span className="text-emerald-400">Model.Model_ID</span></p>
          <p>• <span className="text-amber-400">Specifications.Variant_ID</span> ➔ References <span className="text-purple-400">Variant.Variant_ID</span> (1:1 Constraint)</p>
          <p>• <span className="text-cyan-400">Images.Variant_ID</span> ➔ References <span className="text-purple-400">Variant.Variant_ID</span> (1:N Constraint)</p>
        </div>

      </div>
    </div>
  );
};
