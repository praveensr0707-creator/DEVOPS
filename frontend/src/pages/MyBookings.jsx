import React, { useState, useEffect } from 'react';
import { 
  CalendarCheck2, 
  MapPin, 
  Calendar, 
  Clock, 
  Zap, 
  XCircle, 
  CheckCircle2, 
  QrCode, 
  AlertCircle, 
  RefreshCw 
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MyBookings({ onOpenAuth, onToast }) {
  const { isAuthenticated } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      loadBookings();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const res = await api.getMyBookings();
      setBookings(res.bookings || []);
    } catch (err) {
      console.error('Failed to load bookings', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this charging slot reservation?')) return;
    setCancellingId(bookingId);
    try {
      await api.cancelBooking(bookingId);
      onToast && onToast('Reservation cancelled and charging slot released.', 'info');
      loadBookings();
    } catch (err) {
      onToast && onToast(err.message || 'Failed to cancel reservation', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="py-20 text-center max-w-md mx-auto space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto text-emerald-400">
          <CalendarCheck2 className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-white">Sign In to View Reservations</h2>
        <p className="text-xs text-slate-400">
          Sign in to access your active EV charging passes, reservation references, and booking history.
        </p>
        <button
          onClick={onOpenAuth}
          className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20"
        >
          Sign In Now
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-purple-400" />
            <span>My Charging Reservations</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Review active passes, verified reference IDs, and cancel reservations to release slots.
          </p>
        </div>

        <button
          onClick={loadBookings}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-xs">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-400" />
          Loading your reservations...
        </div>
      ) : bookings.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900 border border-slate-800 text-slate-400 text-xs space-y-2">
          <CalendarCheck2 className="w-8 h-8 mx-auto text-slate-600" />
          <p className="font-semibold text-white">No bookings yet</p>
          <p className="text-slate-500">Go to the Station Finder to reserve your first charging slot.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bookings.map((b) => (
            <div 
              key={b.id} 
              className={`p-5 rounded-2xl border transition-all ${
                b.status === 'confirmed'
                  ? 'bg-slate-900/90 border-emerald-500/40 shadow-xl shadow-emerald-950/20'
                  : 'bg-slate-900/50 border-slate-800 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-white tracking-wider font-mono">
                      {b.booking_ref}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                      b.status === 'confirmed'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}>
                      {b.status}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white mt-1">{b.station_name}</h3>
                  <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                    <span>{b.station_address}, {b.city}</span>
                  </p>
                </div>

                {/* QR Code Pass Box */}
                <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 p-1 flex items-center justify-center text-slate-400 shrink-0">
                  <QrCode className="w-8 h-8 text-emerald-400" />
                </div>
              </div>

              {/* Slot Details */}
              <div className="grid grid-cols-3 gap-2 my-4 p-3 rounded-xl bg-slate-800/40 border border-slate-700/50 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block">Date</span>
                  <span className="font-semibold text-white">{b.booking_date}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Time Window</span>
                  <span className="font-semibold text-white">{b.start_time} - {b.end_time}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Connector</span>
                  <span className="font-semibold text-cyan-400">{b.connector_type}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400">Total Price: </span>
                  <strong className="text-emerald-400 font-bold">₹{b.total_price}</strong>
                </div>

                {b.status === 'confirmed' && (
                  <button
                    onClick={() => handleCancel(b.id)}
                    disabled={cancellingId === b.id}
                    className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-semibold transition-colors"
                  >
                    {cancellingId === b.id ? 'Releasing...' : 'Cancel Reservation'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="text-[11px] text-slate-500 text-center italic">
        * Demonstrated booking records. Slots are tracked in the database to prevent concurrent port double-booking.
      </div>
    </div>
  );
}
