import React, { useState, useEffect } from 'react';
import { 
  Calculator, 
  BatteryCharging, 
  Zap, 
  TrendingDown, 
  Fuel, 
  Clock, 
  CheckCircle2, 
  Car, 
  Sparkles 
} from 'lucide-react';
import { api } from '../services/api';

export default function CostEstimator() {
  const [presets, setPresets] = useState([]);
  const [selectedModel, setSelectedModel] = useState('Tata Nexon EV Max');
  const [batteryCapacity, setBatteryCapacity] = useState(40.5);
  const [currentPct, setCurrentPct] = useState(20);
  const [targetPct, setTargetPct] = useState(80);
  const [tariff, setTariff] = useState(18.0);
  const [powerKw, setPowerKw] = useState(50.0);
  const [efficiencyPct, setEfficiencyPct] = useState(90);

  const [calculation, setCalculation] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadPresets() {
      try {
        const res = await api.getCostPresets();
        setPresets(res.presets || []);
      } catch (err) {
        console.error('Error loading presets', err);
      }
    }
    loadPresets();
  }, []);

  useEffect(() => {
    calculate();
  }, [batteryCapacity, currentPct, targetPct, tariff, powerKw, efficiencyPct]);

  const calculate = async () => {
    if (currentPct >= targetPct) return;
    setLoading(true);
    try {
      const res = await api.estimateCost({
        battery_capacity_kwh: parseFloat(batteryCapacity),
        current_pct: parseFloat(currentPct),
        target_pct: parseFloat(targetPct),
        tariff_per_kwh: parseFloat(tariff),
        charger_power_kw: parseFloat(powerKw),
        efficiency_pct: parseFloat(efficiencyPct)
      });
      setCalculation({ ...res.results, inputs: res.inputs });
    } catch (err) {
      console.error('Calculation error', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = (p) => {
    setSelectedModel(p.model);
    setBatteryCapacity(p.capacity_kwh);
  };

  return (
    <div className="space-y-8 py-4">
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          <Calculator className="w-5 h-5 text-amber-400" />
          <span>EV Charging Cost & Duration Estimator</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Accurately calculate net energy required, grid charging losses, tariffs, and cost savings vs petrol.
        </p>
      </div>

      {/* Preset Vehicle Buttons */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-slate-400">Popular EV Models (Click to Load Specs):</label>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.model}
              onClick={() => handleSelectPreset(p)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                selectedModel === p.model
                  ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400 ring-2 ring-emerald-500/20'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              ⚡ {p.model} ({p.capacity_kwh} kWh)
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Parameters (Left) */}
        <div className="lg:col-span-6 p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-5">
          <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <BatteryCharging className="w-4 h-4 text-emerald-400" />
            <span>Battery & Tariff Parameters</span>
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Battery Capacity (kWh)</label>
              <input
                type="number"
                step="0.1"
                value={batteryCapacity}
                onChange={(e) => setBatteryCapacity(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Electricity Tariff (₹/kWh)</label>
              <input
                type="number"
                step="0.5"
                value={tariff}
                onChange={(e) => setTariff(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {/* Current & Target Sliders */}
          <div className="space-y-4 pt-2 border-t border-slate-800/80">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-slate-300">Current Charge (Start SOC):</span>
                <span className="text-amber-400">{currentPct}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="95"
                value={currentPct}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  setCurrentPct(val);
                  if (val >= targetPct) setTargetPct(val + 5);
                }}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-slate-300">Target Charge (Stop SOC):</span>
                <span className="text-emerald-400">{targetPct}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={targetPct}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  if (val > currentPct) setTargetPct(val);
                }}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>
          </div>

          {/* Charger Power and Loss Efficiency */}
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Charger Speed (kW)</label>
              <select
                value={powerKw}
                onChange={(e) => setPowerKw(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="7.4">7.4 kW (Home AC Wallbox)</option>
                <option value="22">22 kW (AC Destination)</option>
                <option value="30">30 kW (Fast DC)</option>
                <option value="50">50 kW (Superfast DC)</option>
                <option value="120">120 kW (Ultra-Fast DC)</option>
                <option value="150">150 kW (Highway Hypercharger)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Charging Efficiency (%)</label>
              <input
                type="number"
                min="70"
                max="100"
                value={efficiencyPct}
                onChange={(e) => setEfficiencyPct(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
              <span className="text-[10px] text-slate-500">Accounts for 10% thermal loss</span>
            </div>
          </div>
        </div>

        {/* Calculation Output (Right) */}
        <div className="lg:col-span-6 space-y-4">
          {calculation ? (
            <div className="p-6 rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-emerald-500/30 shadow-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Estimated Session Cost</span>
                  <div className="text-3xl font-extrabold text-emerald-400 mt-1">₹{calculation.total_cost}</div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Estimated Duration</span>
                  <div className="text-2xl font-bold text-white mt-1 flex items-center gap-1.5 justify-end">
                    <Clock className="w-5 h-5 text-cyan-400" />
                    <span>{calculation.formatted_duration}</span>
                  </div>
                </div>
              </div>

              {/* Power Tier + Effective Tariff banner */}
              {calculation.tier_label && (
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs">
                  <div>
                    <span className="text-amber-400 font-bold">{calculation.tier_label}</span>
                    <p className="text-slate-400 mt-0.5">
                      Base tariff ₹{calculation.inputs?.tariff_per_kwh ?? '—'}/kWh × {calculation.tier_multiplier}x speed premium
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400">Effective Rate</span>
                    <div className="text-base font-extrabold text-amber-400">₹{calculation.effective_tariff_per_kwh}/kWh</div>
                  </div>
                </div>
              )}

              {/* Energy metrics */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60">
                  <span className="text-slate-400 font-medium">Net Battery Energy Added:</span>
                  <div className="text-base font-bold text-white mt-1">{calculation.net_energy_needed_kwh} kWh</div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60">
                  <span className="text-slate-400 font-medium">Grid Energy Drawn (Loss Adjusted):</span>
                  <div className="text-base font-bold text-cyan-300 mt-1">{calculation.grid_energy_drawn_kwh} kWh</div>
                </div>
              </div>

              {/* Driving Range Added */}
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-emerald-300">Estimated Driving Range Added:</span>
                  <div className="text-xl font-bold text-white mt-0.5">+{calculation.estimated_km_added} km</div>
                </div>
                <Zap className="w-8 h-8 text-emerald-400 opacity-80" />
              </div>

              {/* Comparison vs Petrol */}
              <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-white">
                  <div className="flex items-center gap-1.5">
                    <Fuel className="w-4 h-4 text-amber-400" />
                    <span>Cost Savings vs Petrol Car:</span>
                  </div>
                  <span className="text-emerald-400 text-sm font-extrabold">Save ₹{calculation.fuel_comparison?.estimated_savings}</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Equivalent petrol distance cost: ₹{calculation.fuel_comparison?.equivalent_petrol_cost}. 
                  Switching to EV saves ~{calculation.fuel_comparison?.savings_pct}% per journey.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 text-xs rounded-2xl bg-slate-900 border border-slate-800">
              Adjust parameters to see detailed charging cost breakdown.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
