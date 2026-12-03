import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Plus, 
  Trash2, 
  Edit3, 
  TrendingUp, 
  RefreshCw, 
  Database, 
  DollarSign, 
  Users, 
  MapPin, 
  CalendarCheck2, 
  CheckCircle2, 
  XCircle, 
  X, 
  AlertTriangle 
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard({ onToast }) {
  const { isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [stations, setStations] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stations'); // 'stations', 'bookings', 'tariffs', 'ml'

  // Add station modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newStation, setNewStation] = useState({
    name: '',
    operator: 'Tata Power',
    address: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    latitude: 12.9716,
    longitude: 77.5946,
    power_kw: 60.0,
    pricing_per_kwh: 18.0,
    total_ports: 6,
    available_ports: 4,
    connector_types: ['CCS2', 'Type 2'],
    facilities: ['Restroom', 'Wi-Fi']
  });

  // Retrain state
  const [retraining, setRetraining] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      loadAllAdminData();
    }
  }, [isAdmin]);

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, stRes, bkRes] = await Promise.all([
        api.getAdminStats(),
        api.getStations(),
        api.getAllBookings()
      ]);
      setStats(statsRes);
      setStations(stRes.stations || []);
      setBookings(bkRes.bookings || []);
    } catch (err) {
      console.error('Failed to load admin data', err);
      onToast && onToast(err.message || 'Failed to load admin data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStation = async (e) => {
    e.preventDefault();
    try {
      await api.createStation(newStation);
      onToast && onToast('Charging station created successfully!', 'success');
      setIsAddOpen(false);
      loadAllAdminData();
    } catch (err) {
      onToast && onToast(err.message || 'Failed to add station', 'error');
    }
  };

  const handleDeleteStation = async (id, name) => {
    if (!window.confirm(`Delete station "${name}"?`)) return;
    try {
      await api.deleteStation(id);
      onToast && onToast('Station deleted successfully', 'info');
      loadAllAdminData();
    } catch (err) {
      onToast && onToast(err.message || 'Failed to delete station', 'error');
    }
  };

  const handleCancelBooking = async (id) => {
    if (!window.confirm('Cancel this reservation on behalf of the customer?')) return;
    try {
      await api.cancelBooking(id);
      onToast && onToast('Reservation cancelled by admin', 'info');
      loadAllAdminData();
    } catch (err) {
      onToast && onToast(err.message || 'Failed to cancel', 'error');
    }
  };

  const handleRetrainModel = async () => {
    setRetraining(true);
    try {
      const res = await api.retrainModel();
      onToast && onToast(`Model retrained! New R? Score: ${res.metrics?.r2_score}`, 'success');
      loadAllAdminData();
    } catch (err) {
      onToast && onToast(err.message || 'Retraining failed', 'error');
    } finally {
      setRetraining(false);
    }
  };

  const handleResetData = async () => {
    if (!window.confirm('Reset all demo stations and session data to defaults?')) return;
    try {
      await api.resetDemoData();
      onToast && onToast('Demonstration database reset successfully', 'success');
      loadAllAdminData();
    } catch (err) {
      onToast && onToast(err.message || 'Reset failed', 'error');
    }
  };

  if (!isAdmin) {
    return (
      <div className="py-24 text-center max-w-md mx-auto space-y-3">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto text-red-400">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-white">Administrator Access Required</h2>
        <p className="text-xs text-slate-400">
          You need an administrator account to view the station management dashboard. Sign in with the admin credentials:
        </p>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-emerald-400">
          admin@evcharge.org / Admin@12345
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-4">
      {/* Admin Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-semibold mb-1">
            <Settings className="w-3.5 h-3.5" />
            <span>Role-Based Admin Console</span>
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">System Control & Operations</h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRetrainModel}
            disabled={retraining}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-600/20"
          >
            <TrendingUp className={`w-3.5 h-3.5 ${retraining ? 'animate-spin' : ''}`} />
            <span>{retraining ? 'Retraining...' : 'Retrain ML Model'}</span>
          </button>

          <button
            onClick={handleResetData}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold"
          >
            <Database className="w-3.5 h-3.5 text-amber-400" />
            <span>Reset Demo DB</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {stats?.overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 font-semibold">Total Charging Hubs</span>
            <div className="text-2xl font-extrabold text-white mt-1">{stats.overview.total_stations}</div>
            <div className="text-[11px] text-emerald-400 mt-0.5">{stats.overview.operational_stations} Operational</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 font-semibold">Registered EV Drivers</span>
            <div className="text-2xl font-extrabold text-white mt-1">{stats.overview.total_users}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Role: user</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 font-semibold">Active Bookings</span>
            <div className="text-2xl font-extrabold text-purple-400 mt-1">{stats.overview.active_bookings}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Total Created: {stats.overview.total_bookings}</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 font-semibold">Network Plug Utilization</span>
            <div className="text-2xl font-extrabold text-amber-400 mt-1">{stats.overview.system_utilization_pct}%</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{stats.overview.available_ports} of {stats.overview.total_ports} Plugs Open</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-800 gap-6 text-sm font-semibold">
        <button
          onClick={() => setActiveTab('stations')}
          className={`pb-3 transition-colors ${
            activeTab === 'stations' ? 'text-emerald-400 border-b-2 border-emerald-500' : 'text-slate-400 hover:text-white'
          }`}
        >
          Station Management ({stations.length})
        </button>
        <button
          onClick={() => setActiveTab('bookings')}
          className={`pb-3 transition-colors ${
            activeTab === 'bookings' ? 'text-emerald-400 border-b-2 border-emerald-500' : 'text-slate-400 hover:text-white'
          }`}
        >
          All Customer Bookings ({bookings.length})
        </button>
      </div>

      {/* Tab 1: Station Table & Add Button */}
      {activeTab === 'stations' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Configured Charging Stations</h3>
            <button
              onClick={() => setIsAddOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Station</span>
            </button>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Station</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4">Speed</th>
                  <th className="py-3 px-4">Connectors</th>
                  <th className="py-3 px-4">Plugs</th>
                  <th className="py-3 px-4">Tariff</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                {stations.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="font-bold text-white">{st.name}</div>
                      <div className="text-[11px] text-slate-400">{st.operator}</div>
                    </td>
                    <td className="py-3 px-4">{st.city}</td>
                    <td className="py-3 px-4 font-semibold text-emerald-400">{st.power_kw} kW</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {st.connector_types?.map(c => (
                          <span key={c} className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-cyan-300">
                            {c}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">{st.available_ports} / {st.total_ports}</td>
                    <td className="py-3 px-4 font-bold text-white">₹{st.pricing_per_kwh}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleDeleteStation(st.id, st.name)}
                        className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-800 transition-colors"
                        title="Delete Station"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: All Bookings Audit */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Ref Code</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Station</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Connector</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">{b.booking_ref}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{b.user_name}</div>
                      <div className="text-[11px] text-slate-500">{b.user_email}</div>
                    </td>
                    <td className="py-3 px-4">{b.station_name}</td>
                    <td className="py-3 px-4">
                      <div>{b.booking_date}</div>
                      <div className="text-[11px] text-slate-400">{b.start_time} - {b.end_time}</div>
                    </td>
                    <td className="py-3 px-4">{b.connector_type}</td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                        b.status === 'confirmed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {b.status === 'confirmed' && (
                        <button
                          onClick={() => handleCancelBooking(b.id)}
                          className="text-xs text-red-400 hover:text-red-300 font-semibold"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add New Station */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative">
            <button
              onClick={() => setIsAddOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-white mb-4">Add New Charging Station</h3>

            <form onSubmit={handleCreateStation} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Station Name</label>
                <input
                  type="text"
                  required
                  value={newStation.name}
                  onChange={(e) => setNewStation({...newStation, name: e.target.value})}
                  placeholder="e.g. Jio-bp pulse - MG Road Hub"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Operator</label>
                  <input
                    type="text"
                    required
                    value={newStation.operator}
                    onChange={(e) => setNewStation({...newStation, operator: e.target.value})}
                    placeholder="Tata Power"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={newStation.city}
                    onChange={(e) => setNewStation({...newStation, city: e.target.value})}
                    placeholder="Bengaluru"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  value={newStation.address}
                  onChange={(e) => setNewStation({...newStation, address: e.target.value})}
                  placeholder="Outer Ring Road, Marathahalli"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={newStation.latitude}
                    onChange={(e) => setNewStation({...newStation, latitude: parseFloat(e.target.value)})}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={newStation.longitude}
                    onChange={(e) => setNewStation({...newStation, longitude: parseFloat(e.target.value)})}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Power (kW)</label>
                  <input
                    type="number"
                    required
                    value={newStation.power_kw}
                    onChange={(e) => setNewStation({...newStation, power_kw: parseFloat(e.target.value)})}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Tariff (?)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newStation.pricing_per_kwh}
                    onChange={(e) => setNewStation({...newStation, pricing_per_kwh: parseFloat(e.target.value)})}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-lg shadow-emerald-600/20"
              >
                Save & Publish Station
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
