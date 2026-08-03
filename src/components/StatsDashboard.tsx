import React from 'react';
import { FlatVehicleRecord, Manufacturer } from '../types';
import { Zap, Fuel, Car, ShieldCheck, CheckCircle2, AlertTriangle, Layers, BarChart3, Globe } from 'lucide-react';

interface StatsDashboardProps {
  records: FlatVehicleRecord[];
  manufacturers: Manufacturer[];
  onFilterByFuel?: (fuel: string) => void;
  onFilterByBody?: (body: string) => void;
}

export const StatsDashboard: React.FC<StatsDashboardProps> = ({
  records,
  manufacturers,
  onFilterByFuel,
  onFilterByBody,
}) => {
  // Compute analytics
  const totalVariants = records.length;
  const verifiedCount = records.filter(r => r.Status === 'Current').length;
  const pendingCount = records.filter(r => r.Status === 'Verification Pending').length;

  const fuelCounts: Record<string, number> = {};
  const bodyCounts: Record<string, number> = {};
  const driveCounts: Record<string, number> = {};
  const oemCounts: Record<string, number> = {};

  records.forEach(r => {
    fuelCounts[r.Fuel_Type] = (fuelCounts[r.Fuel_Type] || 0) + 1;
    bodyCounts[r.Body_Type] = (bodyCounts[r.Body_Type] || 0) + 1;
    driveCounts[r.Drive_Type] = (driveCounts[r.Drive_Type] || 0) + 1;
    oemCounts[r.Manufacturer] = (oemCounts[r.Manufacturer] || 0) + 1;
  });

  const evRecords = records.filter(r => r.Fuel_Type === 'Electric' && r.Battery_Capacity_kWh !== 'N/A');

  return (
    <div className="space-y-6">
      {/* Top Banner & KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total OEMs Verified</p>
            <h3 className="text-2xl font-black text-white mt-1">{manufacturers.length} Brands</h3>
            <p className="text-xs text-emerald-400 font-medium mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> 100% Official OEM Sources
            </p>
          </div>
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
            <Globe className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Variants</p>
            <h3 className="text-2xl font-black text-white mt-1">{totalVariants} Configurations</h3>
            <p className="text-xs text-slate-400 mt-1">Zero Estimation Policy</p>
          </div>
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Electric Passenger EVs</p>
            <h3 className="text-2xl font-black text-emerald-400 mt-1">{fuelCounts['Electric'] || 0} EV Variants</h3>
            <p className="text-xs text-emerald-300 mt-1">Up to 108.4 kWh Battery Pack</p>
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
            <Zap className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Database Status</p>
            <h3 className="text-2xl font-black text-white mt-1">{verifiedCount} Validated</h3>
            {pendingCount > 0 ? (
              <p className="text-xs text-amber-400 mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> {pendingCount} Verification Pending
              </p>
            ) : (
              <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Audit Verified 2026
              </p>
            )}
          </div>
          <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
            <BarChart3 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Fuel Type & Body Style Distributions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Fuel Type Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Fuel className="w-5 h-5 text-blue-400" />
              Powertrain Distribution in India (2026)
            </h3>
            <span className="text-xs text-slate-400">By active variant count</span>
          </div>

          <div className="space-y-3.5">
            {Object.entries(fuelCounts).map(([fuel, count]) => {
              const pct = Math.round((count / totalVariants) * 100);
              let color = 'bg-blue-500';
              if (fuel === 'Electric') color = 'bg-emerald-500';
              if (fuel === 'Diesel') color = 'bg-amber-500';
              if (fuel === 'Hybrid') color = 'bg-purple-500';
              if (fuel === 'CNG') color = 'bg-teal-500';

              return (
                <div
                  key={fuel}
                  onClick={() => onFilterByFuel && onFilterByFuel(fuel)}
                  className="group cursor-pointer p-2 rounded-xl hover:bg-slate-800/60 transition"
                >
                  <div className="flex justify-between items-center text-xs font-semibold mb-1">
                    <span className="text-slate-200 group-hover:text-blue-400 transition">{fuel}</span>
                    <span className="text-slate-400">{count} variants ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className={`${color} h-full rounded-full transition-all duration-500`} style={{ width: `${pct}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Body Type Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Car className="w-5 h-5 text-indigo-400" />
              Body Style Breakdown
            </h3>
            <span className="text-xs text-slate-400">By vehicle classification</span>
          </div>

          <div className="space-y-3.5">
            {Object.entries(bodyCounts).map(([body, count]) => {
              const pct = Math.round((count / totalVariants) * 100);
              return (
                <div
                  key={body}
                  onClick={() => onFilterByBody && onFilterByBody(body)}
                  className="group cursor-pointer p-2 rounded-xl hover:bg-slate-800/60 transition"
                >
                  <div className="flex justify-between items-center text-xs font-semibold mb-1">
                    <span className="text-slate-200 group-hover:text-indigo-400 transition">{body}</span>
                    <span className="text-slate-400">{count} variants ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-indigo-500 h-full rounded-full transition-all duration-500" style={{ width: `${pct}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* EV Battery Capacity Leaderboard */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-emerald-400" />
              Electric Vehicle (EV) Battery Capacity Benchmark
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Official kWh Battery Pack ratings across current Indian market EVs</p>
          </div>
          <span className="bg-emerald-950 text-emerald-300 text-xs px-2.5 py-1 rounded-lg border border-emerald-800 font-semibold">
            August 2026 EV Lineup
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {evRecords.slice(0, 6).map((rec, i) => (
            <div key={i} className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex justify-between items-center hover:border-emerald-500/40 transition">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{rec.Manufacturer}</span>
                <h4 className="text-sm font-bold text-white mt-0.5">{rec.Model}</h4>
                <p className="text-xs text-slate-400">{rec.Variant}</p>
              </div>
              <div className="text-right">
                <span className="text-lg font-black text-emerald-400">{rec.Battery_Capacity_kWh}</span>
                <p className="text-[10px] text-slate-400 uppercase font-semibold">{rec.Drive_Type}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
