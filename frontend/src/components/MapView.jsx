import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Navigation, 
  Zap, 
  Clock, 
  Gauge, 
  CheckCircle2, 
  Compass, 
  MapPin, 
  Volume2, 
  VolumeX,
  Crosshair
} from 'lucide-react';
import { api } from '../services/api';

// Calculate bearing angle in degrees between two coordinates [lat, lng]
function getBearing(lat1, lon1, lat2, lon2) {
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const y = Math.sin(dLon) * Math.cos(lat2 * (Math.PI / 180));
  const x = Math.cos(lat1 * (Math.PI / 180)) * Math.sin(lat2 * (Math.PI / 180)) -
            Math.sin(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.cos(dLon);
  const brng = Math.atan2(y, x) * (180 / Math.PI);
  return (brng + 360) % 360;
}

export default function MapView({ 
  stations = [], 
  selectedStation = null, 
  onSelectStation = null,
  userLocation = null,
  setUserLocation = null,
  emergencyRadiusKm = null,
  onBookStation = null,
  className = "h-[500px]"
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const circleRef = useRef(null);
  const routePolylineRef = useRef(null);
  const traveledPolylineRef = useRef(null);
  const driverMarkerRef = useRef(null);
  const originMarkerRef = useRef(null);
  const animFrameRef = useRef(null);

  // Navigation simulation state
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [routeMeta, setRouteMeta] = useState(null); // { distance_km, duration_min, source }
  const [isNavigating, setIsNavigating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hasArrived, setHasArrived] = useState(false);
  const [simulationSpeed, setSimulationSpeed] = useState(3); // 1x, 3x, 5x, 10x
  const [followDriver, setFollowDriver] = useState(true);
  
  // Real-time telemetry
  const [currentProgress, setCurrentProgress] = useState(0); // 0 to 1
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState(0);
  const [remainingDistKm, setRemainingDistKm] = useState(0);
  const [remainingMin, setRemainingMin] = useState(0);
  const [currentBatteryPct, setCurrentBatteryPct] = useState(45);
  const [initialBatteryPct, setInitialBatteryPct] = useState(45);

  // References to keep animation loop clean
  const navStateRef = useRef({
    route: [],
    progress: 0,
    speedMultiplier: 3,
    isNavigating: false,
    isPaused: false,
    followDriver: true,
    totalDistKm: 0,
    totalDurationMin: 0,
    startBattery: 45
  });

  // Keep navStateRef in sync with state
  useEffect(() => {
    navStateRef.current.speedMultiplier = simulationSpeed;
    navStateRef.current.followDriver = followDriver;
  }, [simulationSpeed, followDriver]);

  // Default driver location if userLocation is not passed
  const driverStart = userLocation && userLocation.lat && userLocation.lng 
    ? userLocation 
    : { lat: 12.9352, lng: 77.6245, name: 'Current EV Location' };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [driverStart.lat, driverStart.lng],
        zoom: 13,
        zoomControl: true
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      }).addTo(map);

      // Allow click on map to reposition driver origin if setter provided
      map.on('click', (e) => {
        if (setUserLocation && !navStateRef.current.isNavigating) {
          setUserLocation({
            lat: parseFloat(e.latlng.lat.toFixed(5)),
            lng: parseFloat(e.latlng.lng.toFixed(5)),
            name: 'Pinned Map Location'
          });
        }
      });

      mapInstanceRef.current = map;
    }
  }, []);

  // Update Station and Emergency Radius markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear old station markers
    markersRef.current.forEach(m => map.removeLayer(m));
    markersRef.current = [];

    if (circleRef.current) {
      map.removeLayer(circleRef.current);
      circleRef.current = null;
    }

    const bounds = L.latLngBounds();

    // Render Origin Marker if not actively moving
    if (driverStart && driverStart.lat && driverStart.lng) {
      if (originMarkerRef.current) {
        map.removeLayer(originMarkerRef.current);
      }

      const originIcon = L.divIcon({
        className: 'origin-marker',
        html: `
          <div style="position: relative; width: 26px; height: 26px;">
            <div style="position: absolute; inset: -4px; background: rgba(14, 165, 233, 0.35); border-radius: 50%; animation: pulse 2s infinite;"></div>
            <div style="position: absolute; inset: 2px; background: #0284c7; border: 2.5px solid #ffffff; border-radius: 50%; box-shadow: 0 4px 8px rgba(0,0,0,0.5);"></div>
          </div>
        `,
        iconSize: [26, 26],
        iconAnchor: [13, 13]
      });

      originMarkerRef.current = L.marker([driverStart.lat, driverStart.lng], { icon: originIcon })
        .addTo(map)
        .bindPopup(`
          <div style="font-family: sans-serif; padding: 2px;">
            <div style="font-size: 10px; color: #38bdf8; font-weight: bold; text-transform: uppercase;">Driver Origin</div>
            <div style="font-size: 12px; font-weight: bold; color: #fff;">${driverStart.name || 'Your EV Location'}</div>
            <div style="font-size: 10px; color: #94a3b8; margin-top: 2px;">Click anywhere on map to reposition</div>
          </div>
        `);

      bounds.extend([driverStart.lat, driverStart.lng]);

      if (emergencyRadiusKm) {
        circleRef.current = L.circle([driverStart.lat, driverStart.lng], {
          radius: emergencyRadiusKm * 1000,
          color: '#10b981',
          fillColor: '#10b981',
          fillOpacity: 0.12,
          weight: 2,
          dashArray: '5, 8'
        }).addTo(map);
      }
    }

    // Stations
    stations.forEach(st => {
      const isSelected = selectedStation && selectedStation.id === st.id;
      const isFast = st.power_kw >= 100;
      const isMid = st.power_kw >= 50 && st.power_kw < 100;
      const pinColor = isFast ? '#a855f7' : (isMid ? '#06b6d4' : '#10b981');

      const icon = L.divIcon({
        className: 'station-marker',
        html: `
          <div style="
            background: ${pinColor}; 
            width: ${isSelected ? '34px' : '28px'}; 
            height: ${isSelected ? '34px' : '28px'}; 
            border-radius: 50%; 
            border: 2.5px solid #ffffff;
            box-shadow: 0 4px 12px ${isSelected ? 'rgba(16, 185, 129, 0.8)' : 'rgba(0,0,0,0.5)'}; 
            display: flex; 
            align-items: center; 
            justify-content: center;
            font-size: 13px;
            font-weight: bold;
            color: #ffffff;
            transition: all 0.2s ease;
          ">
            ⚡
          </div>
        `,
        iconSize: [isSelected ? 34 : 28, isSelected ? 34 : 28],
        iconAnchor: [isSelected ? 17 : 14, isSelected ? 17 : 14]
      });

      const marker = L.marker([st.latitude, st.longitude], { icon })
        .addTo(map)
        .bindPopup(`
          <div style="font-family: sans-serif; min-width: 180px;">
            <div style="font-size: 10px; color: #10b981; font-weight: bold; text-transform: uppercase;">${st.operator || 'EV Station'}</div>
            <div style="font-size: 13px; font-weight: bold; color: #fff; margin-top: 2px;">${st.name}</div>
            <div style="font-size: 11px; color: #94a3b8; margin: 2px 0 6px 0;">${st.address}</div>
            <div style="display: flex; justify-content: space-between; font-size: 11px; color: #cbd5e1; border-top: 1px solid #334155; padding-top: 6px;">
              <span>⚡ ${st.power_kw} kW</span>
              <span style="color: #10b981; font-weight: bold;">₹${st.pricing_per_kwh}/kWh</span>
            </div>
            <div style="font-size: 11px; color: ${st.available_ports > 0 ? '#34d399' : '#f87171'}; margin-top: 4px; font-weight: 600;">
              ${st.available_ports} / ${st.total_ports} Plugs Available
            </div>
            <button 
              id="drive-to-st-${st.id}"
              style="width: 100%; margin-top: 8px; padding: 6px 8px; background: #059669; color: #ffffff; border: none; border-radius: 8px; font-size: 11px; font-weight: bold; cursor: pointer;"
            >
              🚗 Drive to this Station
            </button>
          </div>
        `);

      marker.on('click', () => {
        if (onSelectStation) onSelectStation(st);
      });

      marker.on('popupopen', () => {
        const btn = document.getElementById(`drive-to-st-${st.id}`);
        if (btn) {
          btn.onclick = () => {
            if (onSelectStation) onSelectStation(st);
            fetchRouteAndPrepareDrive(driverStart, st);
          };
        }
      });

      markersRef.current.push(marker);
      bounds.extend([st.latitude, st.longitude]);
    });

    if (!isNavigating && stations.length > 0 && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [stations, selectedStation, driverStart.lat, driverStart.lng, emergencyRadiusKm]);

  // Fetch Route when a station is selected or destination changes
  const fetchRouteAndPrepareDrive = useCallback(async (startPoint, targetStation) => {
    if (!startPoint || !targetStation) return;
    try {
      const res = await api.getRoute(
        startPoint.lat,
        startPoint.lng,
        targetStation.latitude,
        targetStation.longitude
      );

      if (res && res.coordinates && res.coordinates.length > 1) {
        setRouteCoordinates(res.coordinates);
        setRouteMeta(res);
        setRemainingDistKm(res.distance_km);
        setRemainingMin(res.duration_min);
        setCurrentSpeedKmh(48);

        // Calculate battery consumption estimate (e.g. 0.15% SOC per km)
        const estDrop = Math.min(35, Math.round(res.distance_km * 0.45));
        setInitialBatteryPct(45);
        setCurrentBatteryPct(45);

        // Update navStateRef
        navStateRef.current.route = res.coordinates;
        navStateRef.current.totalDistKm = res.distance_km;
        navStateRef.current.totalDurationMin = res.duration_min;
        navStateRef.current.progress = 0;
        navStateRef.current.startBattery = 45;

        // Draw static route line on map
        drawRoute(res.coordinates);
      }
    } catch (err) {
      console.error('Failed to fetch route:', err);
    }
  }, []);

  // When selectedStation changes from outside, auto-fetch route
  useEffect(() => {
    if (selectedStation && driverStart) {
      fetchRouteAndPrepareDrive(driverStart, selectedStation);
    }
  }, [selectedStation, driverStart.lat, driverStart.lng]);

  // Draw Route Polyline
  const drawRoute = (coords) => {
    const map = mapInstanceRef.current;
    if (!map || coords.length < 2) return;

    if (routePolylineRef.current) {
      map.removeLayer(routePolylineRef.current);
    }
    if (traveledPolylineRef.current) {
      map.removeLayer(traveledPolylineRef.current);
    }

    // Glowing road polyline
    routePolylineRef.current = L.polyline(coords, {
      color: '#0284c7',
      weight: 6,
      opacity: 0.85,
      lineCap: 'round',
      lineJoin: 'round',
      dashArray: '8, 8'
    }).addTo(map);

    // Traveled line (starts empty)
    traveledPolylineRef.current = L.polyline([], {
      color: '#10b981',
      weight: 6,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(map);

    map.fitBounds(routePolylineRef.current.getBounds(), { padding: [60, 60] });
  };

  // Helper to get point and heading along route based on progress [0..1]
  const getInterpolatedPointAndAngle = (coords, progress) => {
    if (!coords || coords.length < 2) return null;
    const totalSegments = coords.length - 1;
    const globalT = Math.max(0, Math.min(1, progress)) * totalSegments;
    const index = Math.min(Math.floor(globalT), totalSegments - 1);
    const segmentT = globalT - index;

    const p1 = coords[index];
    const p2 = coords[index + 1];

    const lat = p1[0] + (p2[0] - p1[0]) * segmentT;
    const lng = p1[1] + (p2[1] - p1[1]) * segmentT;
    const angle = getBearing(p1[0], p1[1], p2[0], p2[1]);

    const traveledCoords = coords.slice(0, index + 1).concat([[lat, lng]]);

    return { lat, lng, angle, traveledCoords };
  };

  // Create or Update Driver Vehicle Marker
  const updateDriverMarker = (lat, lng, angle) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // SVG icon of top-down futuristic electric vehicle
    const carIconHtml = `
      <div style="
        position: relative; 
        width: 44px; 
        height: 44px; 
        display: flex; 
        align-items: center; 
        justify-content: center;
        transform: rotate(${angle}deg);
        transition: transform 0.1s linear;
      ">
        <!-- Pulse radar ring -->
        <div style="position: absolute; inset: -4px; border-radius: 50%; background: radial-gradient(circle, rgba(16,185,129,0.4) 0%, rgba(16,185,129,0) 70%); animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        
        <!-- Electric Vehicle Body SVG -->
        <svg viewBox="0 0 48 48" width="40" height="40" fill="none" style="filter: drop-shadow(0 6px 12px rgba(0,0,0,0.6));">
          <!-- Car chassis -->
          <rect x="12" y="4" width="24" height="40" rx="8" fill="#0f172a" stroke="#10b981" stroke-width="2.5" />
          
          <!-- Windshields & Glass Roof -->
          <path d="M16 14 H32 L29 20 H19 Z" fill="#38bdf8" fill-opacity="0.8" />
          <path d="M18 28 H30 L32 34 H16 Z" fill="#38bdf8" fill-opacity="0.8" />
          
          <!-- Battery lightning badge on roof -->
          <path d="M25 21 L22 25 H26 L23 29" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          
          <!-- Headlights -->
          <rect x="13" y="4" width="4" height="2" rx="1" fill="#fef08a" />
          <rect x="31" y="4" width="4" height="2" rx="1" fill="#fef08a" />
          
          <!-- Taillights -->
          <rect x="13" y="42" width="4" height="2" rx="1" fill="#ef4444" />
          <rect x="31" y="42" width="4" height="2" rx="1" fill="#ef4444" />
        </svg>
      </div>
    `;

    const carIcon = L.divIcon({
      className: 'driver-car-marker',
      html: carIconHtml,
      iconSize: [44, 44],
      iconAnchor: [22, 22]
    });

    if (!driverMarkerRef.current) {
      driverMarkerRef.current = L.marker([lat, lng], { icon: carIcon, zIndexOffset: 1000 }).addTo(map);
      driverMarkerRef.current.bindPopup(`
        <div style="font-family: sans-serif; font-size: 11px; font-weight: bold; color: #fff;">
          🚗 Driver En Route to Charging Station
        </div>
      `);
    } else {
      driverMarkerRef.current.setLatLng([lat, lng]);
      driverMarkerRef.current.setIcon(carIcon);
    }
  };

  // Main Animation Loop using requestAnimationFrame
  const startDriveSimulation = () => {
    if (!routeCoordinates || routeCoordinates.length < 2) return;

    setIsNavigating(true);
    setIsPaused(false);
    setHasArrived(false);
    navStateRef.current.isNavigating = true;
    navStateRef.current.isPaused = false;

    let lastTime = performance.now();

    const animateStep = (time) => {
      const dt = (time - lastTime) / 1000; // seconds
      lastTime = time;

      if (!navStateRef.current.isPaused && navStateRef.current.isNavigating) {
        // Base route traversal: complete in ~20 seconds at 1x speed
        const speed = navStateRef.current.speedMultiplier;
        const baseRate = 0.045; // ~22 sec complete
        const newProgress = Math.min(1.0, navStateRef.current.progress + (baseRate * speed * dt));
        navStateRef.current.progress = newProgress;
        setCurrentProgress(newProgress);

        // Update driver position and heading
        const pointData = getInterpolatedPointAndAngle(navStateRef.current.route, newProgress);
        if (pointData) {
          updateDriverMarker(pointData.lat, pointData.lng, pointData.angle);

          // Update traveled polyline
          if (traveledPolylineRef.current) {
            traveledPolylineRef.current.setLatLngs(pointData.traveledCoords);
          }

          // Dynamic Telemetry calculation
          const totalDist = navStateRef.current.totalDistKm || 5.0;
          const distCovered = totalDist * newProgress;
          const distRemaining = Math.max(0, (totalDist - distCovered)).toFixed(1);
          setRemainingDistKm(distRemaining);

          const totalDuration = navStateRef.current.totalDurationMin || 10;
          const minLeft = Math.max(0, Math.ceil(totalDuration * (1 - newProgress)));
          setRemainingMin(minLeft);

          // Speed variation based on corners and multiplier
          const simulatedSpeed = Math.round(42 + Math.sin(newProgress * 15) * 8 + (speed * 4));
          setCurrentSpeedKmh(simulatedSpeed);

          // Smooth Battery discharge (e.g. 45% -> 39%)
          const batteryDrop = (distCovered * 0.42);
          const currentBat = Math.max(5, Math.round(navStateRef.current.startBattery - batteryDrop));
          setCurrentBatteryPct(currentBat);

          // Auto-follow map pan
          if (navStateRef.current.followDriver && mapInstanceRef.current) {
            mapInstanceRef.current.panTo([pointData.lat, pointData.lng], { animate: false });
          }
        }

        // Arrival Check
        if (newProgress >= 1.0) {
          navStateRef.current.isNavigating = false;
          setIsNavigating(false);
          setHasArrived(true);
          setCurrentSpeedKmh(0);
          setRemainingDistKm(0);
          setRemainingMin(0);
          return; // Stop animation loop
        }
      }

      animFrameRef.current = requestAnimationFrame(animateStep);
    };

    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = requestAnimationFrame(animateStep);
  };

  // Pause Simulation
  const pauseDriveSimulation = () => {
    setIsPaused(true);
    navStateRef.current.isPaused = true;
  };

  // Resume Simulation
  const resumeDriveSimulation = () => {
    setIsPaused(false);
    navStateRef.current.isPaused = false;
  };

  // Reset Simulation
  const resetDriveSimulation = () => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    setIsNavigating(false);
    setIsPaused(false);
    setHasArrived(false);
    setCurrentProgress(0);
    navStateRef.current.progress = 0;
    navStateRef.current.isNavigating = false;
    navStateRef.current.isPaused = false;

    if (routeMeta) {
      setRemainingDistKm(routeMeta.distance_km);
      setRemainingMin(routeMeta.duration_min);
    }
    setCurrentSpeedKmh(0);
    setCurrentBatteryPct(initialBatteryPct);

    // Reset driver marker to start point
    if (routeCoordinates && routeCoordinates.length > 0) {
      updateDriverMarker(routeCoordinates[0][0], routeCoordinates[0][1], 0);
    }

    // Reset traveled line
    if (traveledPolylineRef.current) {
      traveledPolylineRef.current.setLatLngs([]);
    }

    // Re-center map to whole route
    if (routePolylineRef.current && mapInstanceRef.current) {
      mapInstanceRef.current.fitBounds(routePolylineRef.current.getBounds(), { padding: [60, 60] });
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  return (
    <div className={`relative w-full rounded-2xl overflow-hidden border border-slate-800 shadow-2xl ${className}`}>
      {/* Leaflet Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Floating Driving Telemetry & Navigation HUD */}
      {selectedStation && (
        <div className="absolute top-3 left-3 right-3 z-[400] pointer-events-auto">
          <div className="p-3.5 rounded-2xl bg-slate-900/90 backdrop-blur-md border border-slate-700/80 shadow-2xl text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              
              {/* Trip Header */}
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <Navigation className={`w-4 h-4 text-emerald-400 ${isNavigating && !isPaused ? 'animate-spin' : ''}`} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      {hasArrived ? '🎉 Arrived' : isNavigating ? (isPaused ? '⏸ Paused' : '🚗 Driving En Route') : '📍 Route Ready'}
                    </span>
                    <span className="text-[10px] text-slate-400">· {routeMeta?.source || 'Road'} Navigation</span>
                  </div>
                  <h4 className="text-xs font-bold text-white truncate max-w-[200px] sm:max-w-xs">
                    To: {selectedStation.name}
                  </h4>
                </div>
              </div>

              {/* Live Telemetry Badges */}
              <div className="flex items-center gap-3 text-xs bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700/60">
                {/* Remaining Distance */}
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="font-extrabold text-white">{remainingDistKm}</span>
                  <span className="text-[10px] text-slate-400">km</span>
                </div>

                <div className="w-[1px] h-4 bg-slate-700" />

                {/* Remaining Time */}
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-extrabold text-white">{remainingMin}</span>
                  <span className="text-[10px] text-slate-400">min</span>
                </div>

                <div className="w-[1px] h-4 bg-slate-700" />

                {/* Live Speed */}
                <div className="flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-purple-400" />
                  <span className="font-extrabold text-white">{currentSpeedKmh}</span>
                  <span className="text-[10px] text-slate-400">km/h</span>
                </div>

                <div className="w-[1px] h-4 bg-slate-700" />

                {/* Dynamic Battery SOC */}
                <div className="flex items-center gap-1.5">
                  <Zap className={`w-3.5 h-3.5 ${currentBatteryPct <= 15 ? 'text-red-400 animate-pulse' : 'text-emerald-400'}`} />
                  <span className={`font-extrabold ${currentBatteryPct <= 15 ? 'text-red-400' : 'text-emerald-400'}`}>
                    {currentBatteryPct}%
                  </span>
                </div>
              </div>

              {/* Action Buttons: Start Drive / Pause / Reset / Speed */}
              <div className="flex items-center gap-1.5 ml-auto">
                {!isNavigating ? (
                  <button
                    onClick={startDriveSimulation}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>{hasArrived ? 'Replay Drive' : 'Start Drive'}</span>
                  </button>
                ) : isPaused ? (
                  <button
                    onClick={resumeDriveSimulation}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Resume</span>
                  </button>
                ) : (
                  <button
                    onClick={pauseDriveSimulation}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
                  >
                    <Pause className="w-3.5 h-3.5 fill-white" />
                    <span>Pause</span>
                  </button>
                )}

                <button
                  onClick={resetDriveSimulation}
                  title="Reset trip"
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                {/* Speed Multiplier Toggle */}
                <div className="flex items-center bg-slate-800 rounded-xl p-0.5 border border-slate-700 text-[10px] font-bold">
                  {[1, 3, 5, 10].map((s) => (
                    <button
                      key={s}
                      onClick={() => setSimulationSpeed(s)}
                      className={`px-1.5 py-1 rounded-lg transition-all ${
                        simulationSpeed === s 
                          ? 'bg-emerald-500 text-white shadow' 
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>

                {/* Auto-Follow Toggle */}
                <button
                  onClick={() => setFollowDriver(!followDriver)}
                  title={followDriver ? "Auto-Follow Camera ON" : "Auto-Follow Camera OFF"}
                  className={`p-1.5 rounded-xl border transition-all ${
                    followDriver 
                      ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400' 
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Trip Progress Bar */}
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-3">
              <div 
                className="bg-gradient-to-r from-cyan-500 via-emerald-400 to-emerald-500 h-full transition-all duration-100 ease-linear rounded-full"
                style={{ width: `${Math.round(currentProgress * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Arrival Celebration Modal / Toast */}
      {hasArrived && selectedStation && (
        <div className="absolute inset-x-4 bottom-14 z-[410] flex justify-center pointer-events-auto">
          <div className="p-4 rounded-2xl bg-emerald-950/95 border border-emerald-500/50 shadow-2xl backdrop-blur-md max-w-md w-full flex items-center justify-between gap-4 animate-bounce">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Driver Arrived at Destination!</h4>
                <p className="text-[11px] text-emerald-300">
                  {selectedStation.name} · {selectedStation.available_ports} Ports Available
                </p>
              </div>
            </div>

            {onBookStation && (
              <button
                onClick={() => onBookStation(selectedStation)}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shrink-0 shadow-lg"
              >
                Plug In & Reserve
              </button>
            )}
          </div>
        </div>
      )}

      {/* Map Legend (Bottom Left) */}
      <div className="absolute bottom-3 left-3 z-[400] bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-700/60 shadow-lg text-[10px] text-slate-300 flex items-center gap-3 pointer-events-auto">
        <span className="font-semibold text-slate-400">Power:</span>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <span>&lt;50kW</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
          <span>50-100kW</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
          <span>120kW+</span>
        </div>
        <div className="w-[1px] h-3 bg-slate-700" />
        <div className="flex items-center gap-1.5">
          <span className="text-[11px]">🚗</span>
          <span className="text-emerald-400 font-semibold">Moving Driver</span>
        </div>
      </div>
    </div>
  );
}