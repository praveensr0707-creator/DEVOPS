import React from 'react';
import { Zap, MapPin, ChevronRight, Navigation } from 'lucide-react';

export default function StationCard({ station, onSelect, onBook, onDrive, isSelected }) {
  const isAvailable = station.available_ports > 0;

  return (
    <div 
      onClick={() => onSelect && onSelect(station)}
      className={`p-4 rounded-2xl border transition-all cursor-pointer ${
        isSelected
          ? 'bg-slate-800/90 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xl shadow-emerald-500/10'
          : 'bg-slate-900/60 hover:bg-slate-800/50 border-slate-800 hover:border-slate-700'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            {station.operator}
          </span>
          <h3 className="text-sm font-bold text-white truncate mt-1">{station.name}</h3>
          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 truncate">
            <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
            <span>{station.address}</span>
          </p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-sm font-bold text-emerald-400">₹{station.pricing_per_kwh}</div>
          <div className="text-[10px] text-slate-500">per kWh</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 my-3">
        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
          <Zap className="w-3 h-3 text-amber-400" />
          {station.power_kw} kW
        </span>

        {station.connector_types?.map((conn) => (
          <span key={conn} className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-cyan-950/40 text-cyan-300 border border-cyan-800/40">
            {conn}
          </span>
        ))}

        {station.distance_km !== null && station.distance_km !== undefined && (
          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-emerald-950/40 text-emerald-300 border border-emerald-800/40">
            <Navigation className="w-3 h-3 text-emerald-400" />
            {station.distance_km} km
          </span>
        )}
      </div>

      {station.facilities && station.facilities.length > 0 && (
        <div className="text-[11px] text-slate-400 mb-3 truncate">
          <span className="text-slate-500 font-medium">Amenities: </span>
          {station.facilities.join(', ')}
        </div>
      )}

      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs">
          <span className={`w-2 h-2 rounded-full ${isAvailable ? 'bg-emerald-400 animate-pulse' : 'bg-red-500'}`} />
          <span className={`font-semibold ${isAvailable ? 'text-emerald-300' : 'text-red-400'}`}>
            {station.available_ports} / {station.total_ports} Plugs Free
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onSelect) onSelect(station);
              if (onDrive) onDrive(station);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-700 hover:border-cyan-500 text-xs font-semibold transition-all flex items-center gap-1"
            title="Navigate to station"
          >
            <span>🚗 Drive</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onBook && onBook(station);
            }}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-1"
          >
            <span>Reserve</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}