import React from 'react';
import { 
  LayoutDashboard, 
  MapPin, 
  TrendingUp, 
  ShieldAlert, 
  Calculator, 
  CalendarCheck2, 
  Settings, 
  Zap 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ activePage, setActivePage }) {
  const { isAdmin } = useAuth();

  const menuItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'stations', label: 'Station Finder', icon: MapPin },
    { id: 'demand', label: 'AI Demand Forecast', icon: TrendingUp },
    { id: 'emergency', label: 'Emergency Rescue', icon: ShieldAlert, badge: 'SOS', badgeColor: 'bg-red-500/20 text-red-400 border-red-500/30' },
    { id: 'cost', label: 'Cost Estimator', icon: Calculator },
    { id: 'bookings', label: 'My Reservations', icon: CalendarCheck2 },
  ];

  if (isAdmin) {
    menuItems.push({
      id: 'admin',
      label: 'Admin Console',
      icon: Settings,
      badge: 'Admin',
      badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40'
    });
  }

  return (
    <aside className="w-64 bg-slate-900/90 border-r border-slate-800 flex flex-col shrink-0 min-h-[calc(100vh-4rem)] hidden lg:flex">
      <div className="p-4 space-y-1">
        <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Main Navigation</p>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-500/15 to-transparent text-emerald-400 border-l-4 border-emerald-500 font-semibold'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-auto p-4 m-3 rounded-2xl bg-gradient-to-b from-slate-800/40 to-slate-800/80 border border-slate-700/60">
        <div className="flex items-center gap-2 mb-2">
          <Zap className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-semibold text-white">Project Showcase</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
          AI-Based EV Charging Station Finder, Demand Prediction & Emergency Assistance.
        </p>
        <div className="flex items-center justify-between pt-2 border-t border-slate-700/50 text-[10px] text-slate-500">
          <span>Random Forest ML</span>
          <span className="text-emerald-400 font-medium">92.1% R?</span>
        </div>
      </div>
    </aside>
  );
}
