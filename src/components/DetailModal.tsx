import React from 'react';
import { FlatVehicleRecord, Specification, VehicleImage } from '../types';
import { formatPriceLakhsOrCrores } from '../utils/priceNormalizer';
import { X, ExternalLink, ShieldCheck, Car, Zap, Fuel, Layers, CheckCircle2, Sparkles, Building2, Tag } from 'lucide-react';

interface DetailModalProps {
  record: FlatVehicleRecord | null;
  onClose: () => void;
  specifications: Specification[];
  images: VehicleImage[];
}

export const DetailModal: React.FC<DetailModalProps> = ({
  record,
  onClose,
  specifications,
  images
}) => {
  if (!record) return null;

  const spec = specifications.find(s => s.Variant_ID === record.Variant_ID);
  const variantImages = images.filter(img => img.Variant_ID === record.Variant_ID);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">{record.Manufacturer}</span>
              <span className="text-slate-600">•</span>
              <span className="bg-slate-800 text-slate-300 text-[11px] px-2 py-0.5 rounded font-medium">{record.Body_Type}</span>
              <span className="text-slate-600">•</span>
              <span className="bg-amber-950 text-amber-300 border border-amber-800/60 font-mono text-[11px] font-extrabold px-2 py-0.5 rounded">
                Ex-Showroom: {formatPriceLakhsOrCrores(record.Ex_Showroom_Price_INR)}
              </span>
            </div>
            <h2 className="text-2xl font-black text-white mt-0.5">{record.Model} <span className="text-blue-300 font-bold">{record.Variant}</span></h2>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Verified Status: <span className="text-emerald-400 font-semibold">{record.Status}</span> ({record.Source})
              <span className={`ml-2 px-2 py-0.5 rounded text-[10px] font-bold ${
                record.Source_Confidence === 'OEM_OFFICIAL' || !record.Source_Confidence
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  : record.Source_Confidence === 'THIRD_PARTY_SCRAPER'
                  ? 'bg-amber-950 text-amber-300 border border-amber-800'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}>
                {record.Source_Confidence === 'THIRD_PARTY_SCRAPER' ? '⚠️ THIRD_PARTY_SCRAPER' : '🛡️ OEM_OFFICIAL'}
              </span>
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hero Specs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Powertrain</span>
            <div className="text-sm font-bold text-white mt-1">{record.Fuel_Type}</div>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">{record.Fuel_Type === 'Electric' ? record.Battery_Capacity_kWh : record.Engine_CC}</p>
          </div>

          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Max Power</span>
            <div className="text-sm font-bold text-blue-400 mt-1">{spec?.Power_PS || record.Power_PS || 'N/A'} PS</div>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">Peak Output</p>
          </div>

          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Max Torque</span>
            <div className="text-sm font-bold text-indigo-400 mt-1">{spec?.Torque_Nm || record.Torque_Nm || 'N/A'} Nm</div>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">Peak Torque</p>
          </div>

          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Transmission & Drive</span>
            <div className="text-sm font-bold text-emerald-400 mt-1">{record.Transmission}</div>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">{record.Drive_Type} Layout</p>
          </div>
        </div>

        {/* Detailed Specs List */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
          <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-400" />
            Complete Homologation Specifications
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-900">
              <span className="text-slate-400">Seating Capacity:</span>
              <span className="font-bold text-white">{record.Seating} Passengers</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-900">
              <span className="text-slate-400">Ground Clearance:</span>
              <span className="font-bold text-emerald-400">{spec?.Ground_Clearance_mm || record.Ground_Clearance_mm || 'N/A'} mm</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-900">
              <span className="text-slate-400">Kerb Weight:</span>
              <span className="text-slate-200">{spec?.Kerb_Weight_kg ? `${spec.Kerb_Weight_kg} kg` : 'N/A'}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-900">
              <span className="text-slate-400">Fuel Tank / Range:</span>
              <span className="text-slate-200">{spec?.Fuel_Tank_L ? `${spec.Fuel_Tank_L}` : 'N/A'}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-900">
              <span className="text-slate-400">Factory Tyre Specs:</span>
              <span className="font-mono text-slate-300">{spec?.Tyres || 'N/A'}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-900">
              <span className="text-slate-400">Audit Status:</span>
              <span className="font-semibold text-emerald-400">{record.Status}</span>
            </div>
          </div>
        </div>

        {/* 9 Technical & Salvage Intelligence Fields Card */}
        <div className="bg-slate-950 border border-amber-500/30 rounded-xl p-4 space-y-3">
          <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Technical Powertrain & Vehicle Salvage Attributes
            </span>
            <span className="text-[10px] bg-amber-950/80 text-amber-300 px-2 py-0.5 rounded border border-amber-800 font-mono">
              Recycling & Fleet Engineering Data
            </span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">1. Engine Type</span>
              <span className="font-semibold text-slate-100">{spec?.Engine_Type || record.Engine_Type || 'N/A Engine'}</span>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">2. Gearbox</span>
              <span className="font-semibold text-slate-100">{spec?.Gearbox || record.Gearbox || record.Transmission || 'N/A Gearbox'}</span>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">3. No. of Airbags</span>
              <span className="font-bold text-emerald-400">{spec?.Airbags_Count ?? record.Airbags_Count ?? 'N/A'} Airbag(s)</span>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">4. Battery Position</span>
              <span className="font-semibold text-blue-300">{spec?.Battery_Position || record.Battery_Position || 'N/A'}</span>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">5. Motor Position</span>
              <span className="font-semibold text-indigo-300">{spec?.Motor_Position || record.Motor_Position || 'N/A'}</span>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">6. Typical Scrap Weight</span>
              <span className="font-bold text-amber-300">
                {spec?.Typical_Scrap_Weight_kg || record.Typical_Scrap_Weight_kg || 'N/A'} {typeof (spec?.Typical_Scrap_Weight_kg || record.Typical_Scrap_Weight_kg) === 'number' ? 'kg' : ''}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-slate-900 text-xs">
            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">7. Major Assemblies</span>
              <p className="text-slate-200 mt-0.5 leading-relaxed">{spec?.Major_Assemblies || record.Major_Assemblies || 'N/A'}</p>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">8. High Value Parts</span>
              <p className="text-emerald-300 font-medium mt-0.5 leading-relaxed">{spec?.High_Value_Parts || record.High_Value_Parts || 'N/A'}</p>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">9. Known Salvage Demand</span>
              <p className="text-amber-300 font-semibold mt-0.5 leading-relaxed">{spec?.Known_Salvage_Demand || record.Known_Salvage_Demand || 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Images section */}
        {variantImages.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Associated Official Media</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {variantImages.map(img => (
                <div key={img.Image_ID} className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden group">
                  <img src={img.Image_URL} alt={img.Image_Type} className="w-full h-24 object-cover group-hover:scale-105 transition duration-300" />
                  <div className="p-2 text-[10px] text-slate-400 text-center font-medium bg-slate-900">{img.Image_Type}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Source Link & Actions */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-4 text-xs">
          <a
            href={record.Official_Model_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-1.5 text-blue-400 hover:text-blue-300 font-semibold"
          >
            <span>Visit Official OEM Model Page</span>
            <ExternalLink className="w-4 h-4" />
          </a>

          <button
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-white font-medium px-4 py-2 rounded-xl transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
