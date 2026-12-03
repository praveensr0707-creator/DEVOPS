import React, { useState } from 'react';
import { X, Calendar, Clock, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function BookingModal({ station, isOpen, onClose, onSuccess, onOpenAuth }) {
  const { isAuthenticated } = useAuth();
  const [connector, setConnector] = useState(station?.connector_types?.[0] || 'CCS2');
  const [date, setDate] = useState(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });
  const [time, setTime] = useState('14:00');
  const [duration, setDuration] = useState(60);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [suggestedTimes, setSuggestedTimes] = useState([]);

  if (!isOpen || !station) return null;

  const estEnergy = Math.round(station.power_kw * (duration / 60) * 0.85 * 10) / 10;
  const estCost = Math.round(estEnergy * station.pricing_per_kwh);

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenAuth && onOpenAuth();
      return;
    }

    setLoading(true);
    setError(null);
    setSuggestedTimes([]);

    try {
      const res = await api.createBooking({
        station_id: station.id,
        connector_type: connector,
        booking_date: date,
        start_time: time,
        duration_min: duration
      });
      onSuccess && onSuccess('Charging slot reserved successfully! Reference: ' + res.booking.booking_ref);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to book slot');
      if (err.data?.suggested_alternative_times) {
        setSuggestedTimes(err.data.suggested_alternative_times);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 border-b border-slate-800">
          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            {station.operator}
          </span>
          <h2 className="text-lg font-bold text-white mt-1">{station.name}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{station.address}, {station.city}</p>
        </div>

        <form onSubmit={handleBooking} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{error}</span>
              </div>
              {suggestedTimes.length > 0 && (
                <div className="mt-2 pt-2 border-t border-red-500/20">
                  <p className="text-[11px] text-slate-300 mb-1">Recommended open alternative slots:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedTimes.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => { setTime(t); setError(null); }}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-emerald-600 text-xs text-emerald-300 hover:text-white transition-colors"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Select Connector Type</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {station.connector_types?.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setConnector(c)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                    connector === c
                      ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 ring-2 ring-emerald-500/20'
                      : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Reservation Date</label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Start Time</label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Charging Duration</label>
            <div className="grid grid-cols-4 gap-2">
              {[30, 45, 60, 90].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDuration(mins)}
                  className={`py-2 rounded-xl border text-xs font-semibold transition-all ${
                    duration === mins
                      ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Charger Output:</span>
              <span className="text-white font-medium">{station.power_kw} kW</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Estimated Energy:</span>
              <span className="text-white font-medium">~{estEnergy} kWh</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Tariff Rate:</span>
              <span className="text-white font-medium">₹{station.pricing_per_kwh} / kWh</span>
            </div>
            <div className="pt-2 border-t border-slate-700/50 flex justify-between font-bold text-sm text-emerald-400">
              <span>Total Estimated Cost:</span>
              <span>₹{estCost}</span>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 italic">
            * Academic project simulation. Slot reservations demonstrate real-time conflict-free locking.
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-sm transition-all shadow-lg shadow-emerald-600/20"
          >
            {loading ? 'Confirming Reservation...' : (isAuthenticated ? 'Confirm Slot Reservation' : 'Sign In to Reserve Slot')}
          </button>
        </form>
      </div>
    </div>
  );
}
