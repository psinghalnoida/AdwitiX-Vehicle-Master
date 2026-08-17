import React, { useState } from 'react';
import { FlatVehicleRecord, Specification } from '../types';
import { formatPriceLakhsOrCrores } from '../utils/priceNormalizer';
import { Scale, Check, X, AlertCircle, ExternalLink, Zap, Fuel, Car, ShieldCheck, Sparkles } from 'lucide-react';

interface VariantComparatorProps {
  records: FlatVehicleRecord[];
  specifications: Specification[];
  selectedVariantIds: string[];
  onRemoveFromComp: (variantId: string) => void;
  onClearAll: () => void;
  onSelectVariant: (record: FlatVehicleRecord) => void;
}

export const VariantComparator: React.FC<VariantComparatorProps> = ({
  records,
  specifications,
  selectedVariantIds,
  onRemoveFromComp,
  onClearAll,
  onSelectVariant
}) => {
  const [highlightDiffs, setHighlightDiffs] = useState<boolean>(true);

  // Get selected records
  const selectedRecords = records.filter(r =>
    selectedVariantIds.includes(r.Variant_ID || `${r.Manufacturer}-${r.Model}-${r.Variant}`)
  );

  // Default fallback if fewer than 2 selected: auto suggest first 3 records for demo comparison
  const displayRecords = selectedRecords.length > 0 ? selectedRecords : records.slice(0, 3);

  // Helper for spec retrieval
  const getSpec = (varId?: string) => {
    return specifications.find(s => s.Variant_ID === varId);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Controls Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center space-x-2">
            <Scale className="w-5 h-5 text-blue-400" />
            <h2 className="text-base font-bold text-white">Side-by-Side Variant Specification Comparator</h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Comparing <span className="text-blue-400 font-bold">{displayRecords.length}</span> vehicle configurations ({selectedRecords.length} user selected)
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
          <label className="flex items-center space-x-2 text-xs font-semibold text-slate-300 cursor-pointer bg-slate-800 px-3 py-2 rounded-xl border border-slate-700 select-none">
            <input
              type="checkbox"
              checked={highlightDiffs}
              onChange={(e) => setHighlightDiffs(e.target.checked)}
              className="rounded border-slate-700 text-blue-600 focus:ring-blue-500 bg-slate-900"
            />
            <span>Highlight Specification Differences</span>
          </label>

          {selectedRecords.length > 0 && (
            <button
              onClick={onClearAll}
              className="text-xs text-rose-400 hover:text-rose-300 font-medium px-3 py-2 rounded-xl bg-rose-950/40 border border-rose-800/40 transition"
            >
              Clear Selection
            </button>
          )}
        </div>
      </div>

      {/* Comparison Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[700px] bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800">
                <th className="py-4 px-4 text-left font-bold text-slate-400 uppercase w-48">Specification Parameter</th>
                {displayRecords.map((rec, i) => (
                  <th key={i} className="py-4 px-4 text-left border-l border-slate-800 relative group min-w-[200px]">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">{rec.Manufacturer}</span>
                        <h3 className="text-sm font-black text-white">{rec.Model}</h3>
                        <p className="text-xs text-slate-300 font-medium mt-0.5">{rec.Variant}</p>
                      </div>
                      {selectedRecords.length > 0 && (
                        <button
                          onClick={() => onRemoveFromComp(rec.Variant_ID || `${rec.Manufacturer}-${rec.Model}-${rec.Variant}`)}
                          className="text-slate-500 hover:text-rose-400 transition text-sm font-bold p-1"
                          title="Remove from comparison"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              
              {/* Row 0: Ex-Showroom Price */}
              <tr className="bg-slate-950/40">
                <td className="py-3 px-4 font-bold text-amber-300">Ex-Showroom Price (INR)</td>
                {displayRecords.map((r, i) => (
                  <td key={i} className="py-3 px-4 border-l border-slate-800/80 font-mono font-extrabold text-amber-400 text-sm">
                    {formatPriceLakhsOrCrores(r.Ex_Showroom_Price_INR)}
                  </td>
                ))}
              </tr>

              {/* Row 1: Body Style */}
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Body Style</td>
                {displayRecords.map((r, i) => (
                  <td key={i} className="py-3 px-4 border-l border-slate-800/80 font-medium">
                    <span className="bg-slate-800 text-slate-200 px-2 py-0.5 rounded text-[11px]">{r.Body_Type}</span>
                  </td>
                ))}
              </tr>

              {/* Row 2: Powertrain & Fuel */}
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Powertrain / Fuel</td>
                {displayRecords.map((r, i) => (
                  <td key={i} className="py-3 px-4 border-l border-slate-800/80">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      r.Fuel_Type === 'Electric' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' :
                      r.Fuel_Type === 'Diesel' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                      'bg-slate-800 text-slate-200'
                    }`}>
                      {r.Fuel_Type}
                    </span>
                  </td>
                ))}
              </tr>

              {/* Row 3: Engine Displacement / Battery */}
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Displacement / Battery</td>
                {displayRecords.map((r, i) => (
                  <td key={i} className="py-3 px-4 border-l border-slate-800/80 font-mono">
                    {r.Fuel_Type === 'Electric' ? (
                      <span className="text-emerald-400 font-bold">{r.Battery_Capacity_kWh} Pack</span>
                    ) : (
                      <span className="text-slate-200">{r.Engine_CC}</span>
                    )}
                  </td>
                ))}
              </tr>

              {/* Row 4: Power Rating */}
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Max Power (PS)</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  return (
                    <td key={i} className={`py-3 px-4 border-l border-slate-800/80 font-bold text-blue-400 ${
                      highlightDiffs ? 'bg-blue-950/20' : ''
                    }`}>
                      {spec?.Power_PS || r.Power_PS || 'N/A'} PS
                    </td>
                  );
                })}
              </tr>

              {/* Row 5: Torque Rating */}
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Max Torque (Nm)</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  return (
                    <td key={i} className={`py-3 px-4 border-l border-slate-800/80 font-bold text-indigo-400 ${
                      highlightDiffs ? 'bg-indigo-950/20' : ''
                    }`}>
                      {spec?.Torque_Nm || r.Torque_Nm || 'N/A'} Nm
                    </td>
                  );
                })}
              </tr>

              {/* Row 6: Transmission */}
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Transmission</td>
                {displayRecords.map((r, i) => (
                  <td key={i} className="py-3 px-4 border-l border-slate-800/80 font-medium text-slate-200">
                    {r.Transmission}
                  </td>
                ))}
              </tr>

              {/* Row 7: Drive Layout */}
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Drive Layout</td>
                {displayRecords.map((r, i) => (
                  <td key={i} className="py-3 px-4 border-l border-slate-800/80 font-mono text-slate-300">
                    {r.Drive_Type}
                  </td>
                ))}
              </tr>

              {/* Row 8: Seating Capacity */}
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Seating Capacity</td>
                {displayRecords.map((r, i) => (
                  <td key={i} className="py-3 px-4 border-l border-slate-800/80 font-bold text-slate-200">
                    {r.Seating} Passengers
                  </td>
                ))}
              </tr>

              {/* Row 9: Ground Clearance */}
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Ground Clearance</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  return (
                    <td key={i} className="py-3 px-4 border-l border-slate-800/80 font-semibold text-emerald-400">
                      {spec?.Ground_Clearance_mm || r.Ground_Clearance_mm || 'N/A'} mm
                    </td>
                  );
                })}
              </tr>

              {/* 9 Technical & Salvage Attributes Rows */}
              <tr className="bg-amber-950/20 border-t-2 border-amber-800/40">
                <td className="py-3 px-4 font-bold text-amber-400 uppercase text-[10px] tracking-wider" colSpan={displayRecords.length + 1}>
                  ⚡ Powertrain & Recycling Salvage Intelligence
                </td>
              </tr>

              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Engine Type</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  return (
                    <td key={i} className="py-3 px-4 border-l border-slate-800/80 font-medium text-slate-200">
                      {spec?.Engine_Type || r.Engine_Type || 'N/A'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Gearbox</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  return (
                    <td key={i} className="py-3 px-4 border-l border-slate-800/80 text-slate-200">
                      {spec?.Gearbox || r.Gearbox || r.Transmission || 'N/A'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Airbags Count</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  return (
                    <td key={i} className="py-3 px-4 border-l border-slate-800/80 font-bold text-emerald-400">
                      {spec?.Airbags_Count ?? r.Airbags_Count ?? 'N/A'} Airbag(s)
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Battery Position</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  return (
                    <td key={i} className="py-3 px-4 border-l border-slate-800/80 text-blue-300">
                      {spec?.Battery_Position || r.Battery_Position || 'N/A'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Motor Position</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  return (
                    <td key={i} className="py-3 px-4 border-l border-slate-800/80 text-indigo-300">
                      {spec?.Motor_Position || r.Motor_Position || 'N/A'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Typical Scrap Weight</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  const val = spec?.Typical_Scrap_Weight_kg || r.Typical_Scrap_Weight_kg;
                  return (
                    <td key={i} className="py-3 px-4 border-l border-slate-800/80 font-bold text-amber-300">
                      {val || 'N/A'} {typeof val === 'number' ? 'kg' : ''}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Major Assemblies</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  return (
                    <td key={i} className="py-3 px-4 border-l border-slate-800/80 text-[11px] text-slate-300 leading-relaxed">
                      {spec?.Major_Assemblies || r.Major_Assemblies || 'N/A'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">High Value Parts</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  return (
                    <td key={i} className="py-3 px-4 border-l border-slate-800/80 text-[11px] text-emerald-300 font-medium leading-relaxed">
                      {spec?.High_Value_Parts || r.High_Value_Parts || 'N/A'}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Known Salvage Demand</td>
                {displayRecords.map((r, i) => {
                  const spec = getSpec(r.Variant_ID);
                  return (
                    <td key={i} className="py-3 px-4 border-l border-slate-800/80 text-[11px] text-amber-300 font-semibold leading-relaxed">
                      {spec?.Known_Salvage_Demand || r.Known_Salvage_Demand || 'N/A'}
                    </td>
                  );
                })}
              </tr>

              {/* Row 10: Official Portal */}
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-400">Official OEM Portal</td>
                {displayRecords.map((r, i) => (
                  <td key={i} className="py-3 px-4 border-l border-slate-800/80">
                    <a
                      href={r.Official_Model_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium truncate max-w-[180px]"
                    >
                      <span>Official Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </td>
                ))}
              </tr>

            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
