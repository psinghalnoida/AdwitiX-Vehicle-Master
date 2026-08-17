import React, { useState } from 'react';
import { Manufacturer, VehicleModel, FlatVehicleRecord, VehicleCategory, BodyType, FuelType, TransmissionType, DriveType, LaunchStatus } from '../types';
import { X, PlusCircle, ShieldCheck, AlertTriangle, Building2, Car, Sliders } from 'lucide-react';

interface AddRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  manufacturers: Manufacturer[];
  models: VehicleModel[];
  onAddRecord: (newRecord: FlatVehicleRecord) => void;
}

export const AddRecordModal: React.FC<AddRecordModalProps> = ({
  isOpen,
  onClose,
  manufacturers,
  models,
  onAddRecord
}) => {
  if (!isOpen) return null;

  const [category, setCategory] = useState<VehicleCategory>('Passenger Vehicle');
  const [selectedMfgName, setSelectedMfgName] = useState<string>(manufacturers[0]?.Manufacturer_Name || 'Maruti Suzuki');
  const [modelName, setModelName] = useState<string>('');
  const [variantName, setVariantName] = useState<string>('');
  const [bodyType, setBodyType] = useState<BodyType>('SUV');
  const [fuelType, setFuelType] = useState<FuelType>('Petrol');
  const [engineCC, setEngineCC] = useState<string>('1197cc');
  const [batteryKWh, setBatteryKWh] = useState<string>('N/A');
  const [transmission, setTransmission] = useState<TransmissionType>('Manual');
  const [driveType, setDriveType] = useState<DriveType>('FWD');
  const [seating, setSeating] = useState<number>(5);
  const [powerPS, setPowerPS] = useState<string>('110');
  const [torqueNm, setTorqueNm] = useState<string>('170');
  const [exShowroomPrice, setExShowroomPrice] = useState<string>('850000');
  const [status, setStatus] = useState<LaunchStatus>('Current');
  const [officialURL, setOfficialURL] = useState<string>('https://www.marutisuzuki.com');
  const [source, setSource] = useState<string>('Official Brochure');
  const [sourceConfidence, setSourceConfidence] = useState<'OEM_OFFICIAL' | 'THIRD_PARTY_SCRAPER' | 'UNVERIFIED_SOURCE'>('OEM_OFFICIAL');

  // 9 Technical & Salvage Attributes State
  const [engineType, setEngineType] = useState<string>('1.2L Revotron 3-Cyl Turbo');
  const [gearbox, setGearbox] = useState<string>('5-Speed Manual Synchromesh');
  const [airbagsCount, setAirbagsCount] = useState<number | string>(6);
  const [batteryPosition, setBatteryPosition] = useState<string>('Front Engine Bay 12V / Underfloor Chassis');
  const [motorPosition, setMotorPosition] = useState<string>('Front Axle Mounted / N/A');
  const [typicalScrapWeight, setTypicalScrapWeight] = useState<string>('950');
  const [majorAssemblies, setMajorAssemblies] = useState<string>('Engine Block, Transmission Unit, Steering Column, Suspension Subframe');
  const [highValueParts, setHighValueParts] = useState<string>('Catalytic Converter, ECU Module, Touchscreen Head Unit, Alloy Wheels');
  const [knownSalvageDemand, setKnownSalvageDemand] = useState<string>('High (Body Panels, Doors, Headlamps & Catalytic Converter)');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelName.trim() || !variantName.trim()) {
      alert('Please provide both Model Name and Variant Name.');
      return;
    }

    const uniqueId = `VAR_${Date.now().toString().slice(-4)}`;

    const newRecord: FlatVehicleRecord = {
      Category: category,
      Manufacturer: selectedMfgName,
      Model: modelName.trim(),
      Variant: variantName.trim(),
      Body_Type: bodyType,
      Fuel_Type: fuelType,
      Engine_CC: fuelType === 'Electric' ? 'N/A' : engineCC,
      Battery_Capacity_kWh: fuelType === 'Electric' ? batteryKWh : 'N/A',
      Transmission: transmission,
      Drive_Type: driveType,
      Seating: seating,
      Status: status,
      Official_Model_URL: officialURL.trim() || 'https://www.marutisuzuki.com',
      Source: source.trim() || 'Official Brochure',
      Source_Confidence: sourceConfidence,
      Power_PS: powerPS,
      Torque_Nm: torqueNm,
      Ex_Showroom_Price_INR: exShowroomPrice ? parseInt(exShowroomPrice.replace(/[^0-9]/g, ''), 10) || 850000 : 850000,
      Variant_ID: uniqueId,
      // 9 Technical & Salvage Attributes
      Engine_Type: engineType.trim(),
      Gearbox: gearbox.trim(),
      Airbags_Count: airbagsCount,
      Battery_Position: batteryPosition.trim(),
      Motor_Position: motorPosition.trim(),
      Typical_Scrap_Weight_kg: typicalScrapWeight.trim(),
      Major_Assemblies: majorAssemblies.trim(),
      High_Value_Parts: highValueParts.trim(),
      Known_Salvage_Demand: knownSalvageDemand.trim()
    };

    onAddRecord(newRecord);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-2">
            <PlusCircle className="w-5 h-5 text-blue-400" />
            <h3 className="text-lg font-bold text-white">Add Canonical Vehicle Master Record</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quality Rule Warning */}
        <div className="bg-blue-950/50 border border-blue-800/60 rounded-xl p-3 text-xs text-blue-300 flex items-start space-x-2">
          <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <span>
            <strong>ADWITIX Quality Mandate:</strong> Do not invent variant names or estimate specifications. Every record must be traceable to an official brochure or OEM site. Mark as "Verification Pending" if unconfirmed.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Manufacturer */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Manufacturer</label>
              <select
                value={selectedMfgName}
                onChange={(e) => setSelectedMfgName(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {manufacturers.map(m => (
                  <option key={m.Manufacturer_ID} value={m.Manufacturer_Name}>{m.Manufacturer_Name}</option>
                ))}
              </select>
            </div>

            {/* Model Name */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Model Name</label>
              <input
                type="text"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="e.g. Swift, Curvv, XUV 7XO"
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Variant Name */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Variant Name</label>
              <input
                type="text"
                value={variantName}
                onChange={(e) => setVariantName(e.target.value)}
                placeholder="e.g. ZXi+ DCT, Empowered 55"
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>

            {/* Body Type */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Body Style</label>
              <select
                value={bodyType}
                onChange={(e) => setBodyType(e.target.value as BodyType)}
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="SUV">SUV</option>
                <option value="Hatchback">Hatchback</option>
                <option value="Sedan">Sedan</option>
                <option value="MPV">MPV</option>
                <option value="Crossover">Crossover</option>
                <option value="SUV Coupé">SUV Coupé</option>
                <option value="Pickup">Pickup</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Fuel Type */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Fuel / Powertrain</label>
              <select
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value as FuelType)}
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Electric">Electric (EV)</option>
                <option value="Hybrid">Hybrid</option>
                <option value="CNG">CNG</option>
              </select>
            </div>

            {/* Engine CC / Battery kWh */}
            {fuelType === 'Electric' ? (
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Battery Capacity (kWh)</label>
                <input
                  type="text"
                  value={batteryKWh}
                  onChange={(e) => setBatteryKWh(e.target.value)}
                  placeholder="e.g. 55kWh"
                  className="w-full bg-slate-800 border border-slate-700 text-emerald-400 font-bold rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Engine Displacement (CC)</label>
                <input
                  type="text"
                  value={engineCC}
                  onChange={(e) => setEngineCC(e.target.value)}
                  placeholder="e.g. 1197cc"
                  className="w-full bg-slate-800 border border-slate-700 text-white font-mono rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            )}

            {/* Transmission */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Transmission</label>
              <select
                value={transmission}
                onChange={(e) => setTransmission(e.target.value as TransmissionType)}
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="Manual">Manual</option>
                <option value="Automatic">Automatic</option>
                <option value="AMT">AMT</option>
                <option value="DCT">DCT / DCA</option>
                <option value="e-CVT">e-CVT</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Ex-Showroom Price */}
            <div>
              <label className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block mb-1">Ex-Showroom Price (₹ INR)</label>
              <input
                type="text"
                value={exShowroomPrice}
                onChange={(e) => setExShowroomPrice(e.target.value)}
                placeholder="e.g. 850000 or ₹8.50 Lakh"
                className="w-full bg-slate-800 border border-amber-500/40 text-amber-300 font-mono font-bold rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            {/* Power PS */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Max Power (PS)</label>
              <input
                type="text"
                value={powerPS}
                onChange={(e) => setPowerPS(e.target.value)}
                placeholder="e.g. 110"
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {/* Torque Nm */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Max Torque (Nm)</label>
              <input
                type="text"
                value={torqueNm}
                onChange={(e) => setTorqueNm(e.target.value)}
                placeholder="e.g. 170"
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Drive Layout */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Drive Layout</label>
              <select
                value={driveType}
                onChange={(e) => setDriveType(e.target.value as DriveType)}
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="FWD">FWD</option>
                <option value="RWD">RWD</option>
                <option value="AWD">AWD</option>
                <option value="4WD">4WD</option>
              </select>
            </div>

            {/* Seating */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Seating Capacity</label>
              <input
                type="number"
                value={seating}
                onChange={(e) => setSeating(Number(e.target.value))}
                min={2}
                max={9}
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {/* Status */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Audit Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as LaunchStatus)}
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="Current">Current (Verified)</option>
                <option value="Verification Pending">Verification Pending</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Official URL */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Official Model URL</label>
              <input
                type="url"
                value={officialURL}
                onChange={(e) => setOfficialURL(e.target.value)}
                placeholder="https://..."
                className="w-full bg-slate-800 border border-slate-700 text-blue-300 font-mono rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {/* Source */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Verification Source</label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="e.g. Official Brochure / Press Release"
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {/* Source Confidence */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Source Confidence Priority</label>
              <select
                value={sourceConfidence}
                onChange={(e) => setSourceConfidence(e.target.value as any)}
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="OEM_OFFICIAL">🛡️ OEM_OFFICIAL (High Priority)</option>
                <option value="THIRD_PARTY_SCRAPER">⚠️ THIRD_PARTY_SCRAPER (Lower Priority)</option>
                <option value="UNVERIFIED_SOURCE">❓ UNVERIFIED_SOURCE (Lowest)</option>
              </select>
            </div>
          </div>

          {/* 9 Technical & Salvage Intelligence Fields Form Section */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-4">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
              <span>Powertrain & Salvage Intelligence Attributes</span>
              <span className="text-[10px] text-slate-400 font-mono font-normal">9 Fields</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Engine Type</label>
                <input
                  type="text"
                  value={engineType}
                  onChange={(e) => setEngineType(e.target.value)}
                  placeholder="e.g. 1.2L Revotron 3-Cyl Turbo"
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Gearbox</label>
                <input
                  type="text"
                  value={gearbox}
                  onChange={(e) => setGearbox(e.target.value)}
                  placeholder="e.g. 5-Speed Manual Synchromesh"
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">No. of Airbags</label>
                <input
                  type="text"
                  value={airbagsCount}
                  onChange={(e) => setAirbagsCount(e.target.value)}
                  placeholder="e.g. 6 Airbags"
                  className="w-full bg-slate-900 border border-slate-700 text-emerald-400 font-bold rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Battery Position</label>
                <input
                  type="text"
                  value={batteryPosition}
                  onChange={(e) => setBatteryPosition(e.target.value)}
                  placeholder="e.g. Underfloor Chassis Pack"
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Motor Position</label>
                <input
                  type="text"
                  value={motorPosition}
                  onChange={(e) => setMotorPosition(e.target.value)}
                  placeholder="e.g. Front Axle Mounted"
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Typical Scrap Weight (kg)</label>
                <input
                  type="text"
                  value={typicalScrapWeight}
                  onChange={(e) => setTypicalScrapWeight(e.target.value)}
                  placeholder="e.g. 950"
                  className="w-full bg-slate-900 border border-slate-700 text-amber-300 font-bold rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Major Assemblies</label>
                <input
                  type="text"
                  value={majorAssemblies}
                  onChange={(e) => setMajorAssemblies(e.target.value)}
                  placeholder="e.g. Engine Block, Transmission Case, Cylinder Head"
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">High Value Parts</label>
                <input
                  type="text"
                  value={highValueParts}
                  onChange={(e) => setHighValueParts(e.target.value)}
                  placeholder="e.g. Catalytic Converter, ECU Module, Turbocharger"
                  className="w-full bg-slate-900 border border-slate-700 text-emerald-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Known Salvage Demand</label>
                <input
                  type="text"
                  value={knownSalvageDemand}
                  onChange={(e) => setKnownSalvageDemand(e.target.value)}
                  placeholder="e.g. High (Doors, Headlamps, Engine Spares & Body Panels)"
                  className="w-full bg-slate-900 border border-slate-700 text-amber-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-300 hover:bg-slate-800 transition font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition shadow-lg shadow-blue-600/30"
            >
              Save Record to Master Database
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
