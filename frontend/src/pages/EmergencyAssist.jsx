import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  MapPin, 
  BatteryCharging, 
  AlertTriangle, 
  Phone, 
  Navigation, 
  CheckCircle2, 
  XCircle, 
  Zap, 
  Sparkles, 
  ChevronRight, 
  LifeBuoy, 
  Info,
  Car
} from 'lucide-react';
import MapView from '../components/MapView';
import { api } from '../services/api';

export default function EmergencyAssist({ onBookStation }) {
  // User input states
  const [batteryPct, setBatteryPct] = useState(12);
  const [vehicleRange, setVehicleRange] = useState(38);
  const [safetyMargin, setSafetyMargin] = useState(15);
  const [lat, setLat] = useState(12.9352);
  const [lng, setLng] = useState(77.6245);
  const [selectedLocationName, setSelectedLocationName] = useState('Koramangala, Bengaluru');

  const [selectedEmergencyStation, setSelectedEmergencyStation] = useState(null);
  const [emergencyResult, setEmergencyResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const locationPresets = [
    { name: 'Koramangala, Bengaluru', lat: 12.9352, lng: 77.6245 },
    { name: 'Indiranagar, Bengaluru', lat: 12.9784, lng: 77.6408 },
    { name: 'Connaught Place, New Delhi', lat: 28.6315, lng: 77.2167 },
    { name: 'BKC, Mumbai', lat: 19.0657, lng: 72.8685 },
    { name: 'Cyber City, Gurugram', lat: 28.4950, lng: 77.0895 },
    { name: 'HITEC City, Hyderabad', lat: 17.4504, lng: 78.3808 },
    { name: 'Hinjawadi, Pune', lat: 18.5912, lng: 73.7389 }
  ];

  useEffect(() => {
    runEmergencyAssist();
  }, []);

  const runEmergencyAssist = async () => {
    setLoading(true);
    try {
      const res = await api.emergencyAssist({
        lat,
        lng,
        battery_pct: parseFloat(batteryPct),
        vehicle_range_km: parseFloat(vehicleRange),
        safety_margin_pct: parseFloat(safetyMargin)
      });
      setEmergencyResult(res);
      // Auto-select safest station
      if (res.recommended_station) {
        setSelectedEmergencyStation(res.recommended_station);
      }
    } catch (err) {
      console.error('Emergency calculation error', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePresetSelect = (preset) => {
    setSelectedLocationName(preset.name);
    setLat(preset.lat);
    setLng(preset.lng);
  };

  const detectLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLat(pos.coords.latitude);
          setLng(pos.coords.longitude);
          setSelectedLocationName('Detected Device GPS');
          runEmergencyAssist();
        },
        (err) => {
          alert('GPS permission denied or unavailable. Using selected metro coordinate.');
        }
      );
    }
  };

  const reachableStations = emergencyResult?.stations?.filter(s => s.reachability === 'reachable') || [];
  const riskyStations = emergencyResult?.stations?.filter(s => s.reachability === 'risky') || [];
  const unreachableStations = emergencyResult?.stations?.filter(s => s.reachability === 'unreachable') || [];

  return (
    <div className="space-y-8 py-4">
      {/* Title */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold mb-2">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Battery Range Guardian & Emergency Navigation Engine</span>
        </div>
        <h1 className="text-xl font-bold text-white tracking-tight">
          Low-Battery Emergency Assistance & Live Station Routing
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Dynamically calculates whether nearby charging stations can be reached safely, and animates driver route navigation to the nearest safe charger.
        </p>
      </div>

      {/* Control Panel: Battery %, Range, Location */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Battery % Slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-300">Remaining Battery (SOC)</label>
              <span className={`text-sm font-extrabold ${batteryPct <= 15 ? 'text-red-400' : 'text-amber-400'}`}>
                {batteryPct}%
              </span>
            </div>
            <input
              type="range"
              min="2"
              max="100"
              value={batteryPct}
              onChange={(e) => {
                const val = e.target.value;
                setBatteryPct(val);
                setVehicleRange(Math.round(val * 3.2));
              }}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>2% (Critical)</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>

          {/* Vehicle Range */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-300">Estimated Range Left</label>
              <span className="text-sm font-extrabold text-white">{vehicleRange} km</span>
            </div>
            <input
              type="number"
              min="1"
              max="500"
              value={vehicleRange}
              onChange={(e) => setVehicleRange(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <div className="text-[11px] text-slate-400 mt-1">
              Safe Reserve Buffer ({safetyMargin}%): <strong className="text-emerald-400">{Math.round(vehicleRange * (1 - safetyMargin / 100))} km</strong>
            </div>
          </div>

          {/* Current Location Presets */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-300">Current Position</label>
              <button
                onClick={detectLocation}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
              >
                <Navigation className="w-3 h-3" />
                <span>Use Device GPS</span>
              </button>
            </div>
            <select
              value={selectedLocationName}
              onChange={(e) => {
                const p = locationPresets.find(x => x.name === e.target.value);
                if (p) handlePresetSelect(p);
              }}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
            >
              {locationPresets.map(p => (
                <option key={p.name} value={p.name}>{p.name}</option>
              ))}
            </select>
            <div className="text-[10px] text-slate-500 mt-1">
              Lat: {lat.toFixed(4)}, Lng: {lng.toFixed(4)}
            </div>
          </div>
        </div>

        <button
          onClick={runEmergencyAssist}
          disabled={loading}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-red-600/25 transition-all"
        >
          {loading ? 'Evaluating Station Reachability...' : 'Recalculate Reachable Stations'}
        </button>
      </div>

      {/* Emergency Status Banner */}
      {emergencyResult && (
        <div className={`p-5 rounded-2xl border flex items-start gap-3.5 shadow-xl ${
          emergencyResult.status === 'safe'
            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
            : (emergencyResult.status === 'warning'
                ? 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                : 'bg-red-950/70 border-red-500/50 text-red-200')
        }`}>
          {emergencyResult.status === 'safe' ? (
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-6 h-6 text-red-400 shrink-0" />
          )}
          <div className="flex-1">
            <h3 className="text-sm font-bold uppercase tracking-wide">
              {emergencyResult.status === 'safe' ? 'Safe Reachability Confirmed' : 'Battery Range Warning'}
            </h3>
            <p className="text-xs mt-1 leading-relaxed">{emergencyResult.alert_message}</p>
          </div>
        </div>
      )}

      {/* Map + Reachability List Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Ranked Reachable Stations */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="font-semibold text-white">Ranked Charging Stations</span>
            <span>{reachableStations.length} Safe · {riskyStations.length} Risky</span>
          </div>

          <div className="space-y-3 max-h-[620px] overflow-y-auto pr-2">
            {emergencyResult?.stations?.map((st) => (
              <div 
                key={st.id}
                onClick={() => setSelectedEmergencyStation(st)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  selectedEmergencyStation?.id === st.id
                    ? 'ring-2 ring-emerald-500 bg-slate-800/90 border-emerald-400 shadow-lg shadow-emerald-500/10'
                    : st.reachability === 'reachable'
                      ? 'bg-slate-900/90 border-emerald-500/40 hover:bg-slate-800/50'
                      : (st.reachability === 'risky'
                          ? 'bg-slate-900/90 border-amber-500/40 hover:bg-slate-800/50'
                          : 'bg-slate-900/40 border-slate-800 opacity-60')
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <span 
                      className="text-[10px] font-bold px-2 py-0.5 rounded border"
                      style={{ 
                        color: st.reachability_color, 
                        borderColor: `${st.reachability_color}40`,
                        backgroundColor: `${st.reachability_color}15`
                      }}
                    >
                      {st.reachability_label}
                    </span>
                    <h4 className="text-xs font-bold text-white mt-1.5 truncate">{st.name}</h4>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{st.address}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-extrabold text-white">{st.distance_km} km</div>
                    <div className="text-[10px] text-slate-500">~{st.estimated_drive_min} min drive</div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px]">
                  <div className="text-slate-400">
                    Est. Arrival SOC: <strong className="text-emerald-400">{st.estimated_arrival_battery_pct}%</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEmergencyStation(st);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-700 text-xs font-semibold"
                    >
                      🚗 Drive
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onBookStation(st);
                      }}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs"
                    >
                      Reserve Now
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Emergency Map View with Driver Animation */}
        <div className="lg:col-span-7 space-y-4">
          <MapView
            stations={emergencyResult?.stations || []}
            selectedStation={selectedEmergencyStation}
            onSelectStation={(st) => setSelectedEmergencyStation(st)}
            userLocation={{ lat, lng, name: selectedLocationName }}
            setUserLocation={(loc) => {
              setLat(loc.lat);
              setLng(loc.lng);
              setSelectedLocationName(loc.name);
            }}
            emergencyRadiusKm={emergencyResult?.user_state?.effective_range_km}
            onBookStation={onBookStation}
            className="h-[520px]"
          />

          {/* Roadside Assistance Hotline Contacts */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <LifeBuoy className="w-4 h-4 text-cyan-400" />
              <span>Verified Roadside EV Assistance Hotlines</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {emergencyResult?.emergency_contacts?.map((contact) => (
                <div key={contact.service} className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <div className="text-[11px] font-bold text-white truncate">{contact.service}</div>
                  <div className="text-xs font-extrabold text-emerald-400 mt-1 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    <span>{contact.contact}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">{contact.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Energy Saving Tips */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          <span>Battery Range Extension Tips (Save up to 20% Energy)</span>
        </h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-300">
          {emergencyResult?.energy_saving_tips?.map((tip, idx) => (
            <li key={idx} className="flex items-start gap-2 bg-slate-800/40 p-2.5 rounded-xl border border-slate-700/40">
              <span className="text-emerald-400 font-bold shrink-0">✓</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="text-[11px] text-slate-500 italic text-center">
        * System simulation for college research showcase. Does not automatically dispatch physical emergency vehicles.
      </div>
    </div>
  );
}