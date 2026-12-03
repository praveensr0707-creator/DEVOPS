import React from 'react';
import { 
  Zap, 
  MapPin, 
  TrendingUp, 
  ShieldAlert, 
  Calculator, 
  CalendarCheck2, 
  ArrowRight, 
  Sparkles, 
  CheckCircle2, 
  Cpu, 
  Activity, 
  Compass 
} from 'lucide-react';

export default function LandingPage({ setActivePage, onOpenAuth }) {
  const features = [
    {
      icon: MapPin,
      title: 'Smart Station Finder',
      desc: 'Interactive map across major metro hubs with connector filters (CCS2, Type 2, GB/T, CHAdeMO) and live port telemetry.',
      page: 'stations',
      color: 'from-emerald-500/20 to-teal-500/20 text-emerald-400'
    },
    {
      icon: TrendingUp,
      title: 'AI Demand Prediction',
      desc: 'Scikit-learn Random Forest regression predicting hourly station congestion, diurnal curves, and Low/Med/High utilization.',
      page: 'demand',
      color: 'from-blue-500/20 to-cyan-500/20 text-cyan-400'
    },
    {
      icon: ShieldAlert,
      title: 'Low-Battery Emergency Assist',
      desc: 'Intelligent reachability engine computing safe radius with a 15% reserve safety buffer, route distance, and 24/7 rescue contacts.',
      page: 'emergency',
      color: 'from-red-500/20 to-amber-500/20 text-red-400'
    },
    {
      icon: CalendarCheck2,
      title: 'Conflict-Free Slot Booking',
      desc: 'Reserve fast charging slots in advance with automated concurrency locking that prevents double-booking.',
      page: 'bookings',
      color: 'from-purple-500/20 to-pink-500/20 text-purple-400'
    },
    {
      icon: Calculator,
      title: 'Charging Cost Estimator',
      desc: 'Model-specific EV calculations with grid thermal losses, charging durations, and petrol vs electric cost savings.',
      page: 'cost',
      color: 'from-amber-500/20 to-orange-500/20 text-amber-400'
    },
    {
      icon: Cpu,
      title: 'Admin Analytics Portal',
      desc: 'Full administrative station management, live booking oversight, tariff updating, and one-click ML model retraining.',
      page: 'admin',
      color: 'from-indigo-500/20 to-blue-500/20 text-indigo-400'
    }
  ];

  return (
    <div className="space-y-16 py-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-slate-800/80 via-slate-900/90 to-slate-950 border border-slate-700/80 p-8 sm:p-14 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-Powered Smart Mobility Platform ? College Engineering Project</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.15]">
            AI-Based Smart EV Charging Station Finder, <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">Demand Prediction</span> & Emergency Assistance
          </h1>

          <p className="mt-5 text-sm sm:text-base text-slate-300 leading-relaxed">
            A comprehensive, software-only EV charging intelligence ecosystem integrating interactive OpenStreetMap routing, 
            Scikit-Learn Random Forest congestion forecasting, battery-aware emergency reachability buffers, and conflict-free reservations.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActivePage('stations')}
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-xl shadow-emerald-600/25 flex items-center gap-2 transition-all hover:scale-[1.02]"
            >
              <Compass className="w-4 h-4" />
              <span>Find Stations on Map</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setActivePage('emergency')}
              className="px-6 py-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 font-semibold text-sm flex items-center gap-2 transition-all"
            >
              <ShieldAlert className="w-4 h-4 text-red-400" />
              <span>Low-Battery Emergency SOS</span>
            </button>

            <button
              onClick={() => setActivePage('demand')}
              className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-sm flex items-center gap-2 transition-all"
            >
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              <span>ML Demand Model</span>
            </button>
          </div>

          {/* Metrics bar */}
          <div className="mt-12 pt-8 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-2xl font-extrabold text-white">24+</div>
              <div className="text-xs text-slate-400 font-medium">Curated EV Hubs</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-emerald-400">92.1%</div>
              <div className="text-xs text-slate-400 font-medium">Random Forest R? Score</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-cyan-400">64,800</div>
              <div className="text-xs text-slate-400 font-medium">Historical Training Records</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-amber-400">100%</div>
              <div className="text-xs text-slate-400 font-medium">Conflict-Free Bookings</div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section>
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl font-bold text-white tracking-tight">Engineered System Modules</h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            Explore the core technical capabilities designed to assist electric vehicle drivers and charging station operators.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                onClick={() => setActivePage(f.page)}
                className="group p-6 rounded-2xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer shadow-lg hover:shadow-2xl"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-white group-hover:text-emerald-400 transition-colors flex items-center justify-between">
                  <span>{f.title}</span>
                  <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed mt-2">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
