import React, { useState, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  Filter, 
  Zap, 
  BatteryCharging, 
  Compass, 
  X, 
  Info, 
  ChevronRight, 
  RefreshCw,
  Navigation,
  Car
} from 'lucide-react';
import MapView from '../components/MapView';
import StationCard from '../components/StationCard';
import { api } from '../services/api';

const ORIGIN_PRESETS = [
  { name: 'Koramangala, Bengaluru', lat: 12.9352, lng: 77.6245 },
  { name: 'Indiranagar, Bengaluru', lat: 12.9784, lng: 77.6408 },
  { name: 'MG Road, Bengaluru', lat: 12.9756, lng: 77.6097 },
  { name: 'Connaught Place, New Delhi', lat: 28.6315, lng: 77.2167 },
  { name: 'Aerocity, New Delhi', lat: 28.5529, lng: 77.1215 },
  { name: 'BKC, Mumbai', lat: 19.0657, lng: 72.8685 },
  { name: 'Andheri West, Mumbai', lat: 19.1363, lng: 72.8277 },
  { name: 'HITEC City, Hyderabad', lat: 17.4504, lng: 78.3808 },
  { name: 'Hinjawadi, Pune', lat: 18.5912, lng: 73.7389 }
];

export default function StationFinder({ selectedStation, setSelectedStation, onBookStation }) {
  const [stations, setStations] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);

  // Driver Origin Location State
  const [userLocation, setUserLocation] = useState(ORIGIN_PRESETS[0]);

  // Filters
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedConnector, setSelectedConnector] = useState('');
  const [minPower, setMinPower] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Alternatives modal
  const [alternatives, setAlternatives] = useState(null);
  const [loadingAlt, setLoadingAlt] = useState(false);

  useEffect(() => {
    fetchStations();
  }, [selectedCity, selectedConnector, minPower]);

  const fetchStations = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedCity) params.city = selectedCity;
      if (selectedConnector) params.connector = selectedConnector;
      if (minPower) params.min_power = minPower;
      if (searchQuery) params.search = searchQuery;
      if (userLocation?.lat && userLocation?.lng) {
        params.lat = userLocation.lat;
        params.lng = userLocation.lng;
      }

      const res = await api.getStations(params);
      setStations(res.stations || []);
      if (res.cities && res.cities.length) setCities(res.cities);
      
      // Auto-select first station if none selected
      if (!selectedStation && res.stations && res.stations.length > 0) {
        setSelectedStation(res.stations[0]);
      }
    } catch (err) {
      console.error('Failed to load stations', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchStations();
  };

  const handleViewAlternatives = async (stationId) => {
    setLoadingAlt(true);
    try {
      const res = await api.getAlternatives(stationId);
      setAlternatives(res);
    } catch (err) {
      console.error('Failed to load alternatives', err);
    } finally {
      setLoadingAlt(false);
    }
  };

  const handleDetectGPS = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const detected = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            name: 'Device GPS Location'
          };
          setUserLocation(detected);
        },
        (err) => {
          alert('GPS permission not granted or unavailable. You can choose a preset location or click anywhere on the map.');
        }
      );
    }
  };

  return (
    <div className="space-y-6 py-4">
      {/* Header & Search Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-400" />
            <span>Smart EV Charging Station Finder & Driver Navigation</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Locate optimal charging stations, filter speeds, and simulate live driver vehicle navigation directly on the interactive map.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search station, operator, address..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 shadow-inner"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 transition-all shrink-0"
          >
            Search
          </button>
        </form>
      </div>

      {/* Driver Location Selection Bar */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900/95 to-slate-900 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0">
            <Car className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">Driver Origin</span>
              <span className="text-[10px] text-slate-500">· Click map to re-pin</span>
            </div>
            <div className="text-xs font-bold text-white mt-0.5">
              {userLocation?.name || 'Selected Location'} 
              <span className="text-[11px] font-normal text-slate-400 ml-2">
                ({userLocation?.lat?.toFixed(4)}, {userLocation?.lng?.toFixed(4)})
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={userLocation?.name}
            onChange={(e) => {
              const found = ORIGIN_PRESETS.find(p => p.name === e.target.value);
              if (found) setUserLocation(found);
            }}
            className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {ORIGIN_PRESETS.map((p) => (
              <option key={p.name} value={p.name}>{p.name}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleDetectGPS}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Use GPS</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mr-1">
          <Filter className="w-3.5 h-3.5 text-emerald-400" />
          <span>Filters:</span>
        </div>

        {/* City Filter */}
        <select
          value={selectedCity}
          onChange={(e) => setSelectedCity(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
        >
          <option value="">All Metro Cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        {/* Connector Filter */}
        <select
          value={selectedConnector}
          onChange={(e) => setSelectedConnector(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
        >
          <option value="">All Connector Types</option>
          <option value="CCS2">CCS2 (Standard DC)</option>
          <option value="Type 2">Type 2 (AC Fast)</option>
          <option value="CHAdeMO">CHAdeMO (DC)</option>
          <option value="GB/T">GB/T</option>
        </select>

        {/* Min Power Filter */}
        <select
          value={minPower}
          onChange={(e) => setMinPower(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
        >
          <option value="">Any Charging Speed</option>
          <option value="30">30+ kW Fast</option>
          <option value="60">60+ kW Superfast</option>
          <option value="120">120+ kW Ultra-Fast</option>
        </select>

        {(selectedCity || selectedConnector || minPower || searchQuery) && (
          <button
            onClick={() => {
              setSelectedCity('');
              setSelectedConnector('');
              setMinPower('');
              setSearchQuery('');
            }}
            className="text-xs text-red-400 hover:text-red-300 font-medium flex items-center gap-1 ml-auto"
          >
            <X className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      {/* Main Split: Left Station List & Details, Right Interactive Map with Driver Animation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Station Cards */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>Showing <strong className="text-white">{stations.length}</strong> stations</span>
            <span className="text-[11px] text-emerald-400 font-medium">Click 🚗 Drive to animate</span>
          </div>

          <div className="space-y-3 max-h-[640px] overflow-y-auto pr-2">
            {loading ? (
              <div className="py-20 text-center text-slate-500 text-xs">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-400" />
                Loading stations...
              </div>
            ) : stations.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
                No charging stations match your active filters. Try resetting filters.
              </div>
            ) : (
              stations.map((st) => (
                <div key={st.id} className="relative">
                  <StationCard
                    station={st}
                    isSelected={selectedStation?.id === st.id}
                    onSelect={(s) => setSelectedStation(s)}
                    onBook={(s) => onBookStation(s)}
                    onDrive={(s) => {
                      setSelectedStation(s);
                    }}
                  />
                  {/* Suggest alternatives button */}
                  <button
                    onClick={() => handleViewAlternatives(st.id)}
                    className="mt-1 text-[11px] text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1 px-3 py-1"
                  >
                    <span>Need alternative stations nearby?</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Leaflet Map with Driver Vehicle Animation */}
        <div className="lg:col-span-7">
          <div className="sticky top-20">
            <MapView
              stations={stations}
              selectedStation={selectedStation}
              onSelectStation={(st) => setSelectedStation(st)}
              userLocation={userLocation}
              setUserLocation={(loc) => setUserLocation(loc)}
              onBookStation={(st) => onBookStation(st)}
              className="h-[640px]"
            />
          </div>
        </div>
      </div>

      {/* Alternative Stations Dialog Modal */}
      {alternatives && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative">
            <button
              onClick={() => setAlternatives(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-sm font-bold text-white mb-1">Recommended Alternatives</h3>
            <p className="text-xs text-slate-400 mb-4">
              Alternative stations nearby with higher port availability or fast charging:
            </p>

            <div className="space-y-2.5">
              {alternatives.alternatives?.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No other stations found in this immediate area.</p>
              ) : (
                alternatives.alternatives.map((alt) => (
                  <div key={alt.id} className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white">{alt.name}</h4>
                      <p className="text-[11px] text-slate-400">{alt.power_kw} kW · ₹{alt.pricing_per_kwh}/kWh</p>
                      <span className="text-[10px] text-emerald-400 font-semibold">{alt.available_ports} Ports Available</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedStation(alt);
                          setAlternatives(null);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-700 text-xs font-semibold"
                      >
                        🚗 Drive
                      </button>
                      <button
                        onClick={() => {
                          setAlternatives(null);
                          onBookStation(alt);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                      >
                        Book This
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}