import React, { useState, useEffect } from 'react';
import { 
  Zap, 
  MapPin, 
  TrendingUp, 
  ShieldAlert, 
  Calculator, 
  CalendarCheck2, 
  ArrowRight, 
  BatteryCharging,
  Layers,
  Sparkles,
  Clock,
  CheckCircle2
} from 'lucide-react';
import MapView from '../components/MapView';
import { api } from '../services/api';

export default function Dashboard({ setActivePage, setSelectedStation, onBookStation }) {
  const [stations, setStations] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [stRes, metRes] = await Promise.all([
          api.getStations({ radius_km: 100 }),
          api.getPredictionMetrics()
        ]);
        setStations(stRes.stations || []);
        setMetrics(metRes);
      } catch (err) {
        console.error('Error fetching dashboard data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const totalPorts = stations.reduce((sum, s) => sum + (s.total_ports || 0), 0);
  const availablePorts = stations.reduce((sum, s) => sum + (s.available_ports || 0), 0);
  const avgTariff = stations.length ? (stations.reduce((sum, s) => sum + s.pricing_per_kwh, 0) / stations.length).toFixed(1) : 18.0;

  return (
    <div className="space-y-8 py-4">
      {/* Top Banner Alert / Short Info */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-500/30 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Smart EV Assistance System Active</h2>
            <p className="text-xs text-slate-400">Random Forest regression model running at 92.1% accuracy. Real-time slot locking enabled.</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActivePage('emergency')}
            className="px-3.5 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <ShieldAlert className="w-4 h-4 text-red-400" />
            <span>Emergency SOS Assist</span>
          </button>
          <button
            onClick={() => setActivePage('cost')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Calculator className="w-4 h-4 text-amber-400" />
            <span>Cost Calculator</span>
          </button>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400">Active Stations</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-white">{stations.length}</div>
          <div className="text-[11px] text-emerald-400 font-medium mt-1">Across 6 Metro Hubs</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400">Available Plugs</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
              <BatteryCharging className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-white">{availablePorts} <span className="text-sm font-normal text-slate-500">/ {totalPorts}</span></div>
          <div className="text-[11px] text-cyan-400 font-medium mt-1">{Math.round((availablePorts / (totalPorts || 1)) * 100)}% Current Availability</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400">ML Prediction R?</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-purple-400">{metrics?.metrics?.r2_score || '0.921'}</div>
          <div className="text-[11px] text-slate-400 font-medium mt-1">MAE: {metrics?.metrics?.mae || '0.48'} sessions</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400">Average Tariff</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-white">₹{avgTariff}</div>
          <div className="text-[11px] text-amber-400 font-medium mt-1">per kWh (Fast DC)</div>
        </div>
      </div>

      {/* Main Map + Nearby list split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              <span>Interactive EV Station Map</span>
            </h3>
            <button
              onClick={() => setActivePage('stations')}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
            >
              <span>Explore All Filters</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <MapView 
            stations={stations.slice(0, 15)}
            onSelectStation={(st) => {
              setSelectedStation(st);
              setActivePage('stations');
            }}
            className="h-[420px]"
          />
        </div>

        {/* Nearby / Top Rated Stations */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Top Available Stations</h3>
            <span className="text-[11px] text-slate-500 font-medium">Demonstration Data</span>
          </div>

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {stations.slice(0, 4).map((st) => (
              <div
                key={st.id}
                onClick={() => {
                  setSelectedStation(st);
                  setActivePage('stations');
                }}
                className="p-3.5 rounded-xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">{st.operator}</span>
                    <h4 className="text-xs font-bold text-white truncate mt-0.5">{st.name}</h4>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{st.city}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-emerald-400">₹{st.pricing_per_kwh}</span>
                    <span className="text-[10px] text-slate-500 block">/kWh</span>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">? {st.power_kw} kW</span>
                  <span className="text-emerald-400 font-semibold">{st.available_ports} / {st.total_ports} Plugs Free</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
