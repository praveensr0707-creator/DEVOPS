import json
import math
import requests
from flask import Blueprint, request, jsonify
from backend.database import get_db
from backend.routes.station_routes import haversine_distance
from backend.config import Config

emergency_bp = Blueprint('emergency', __name__)

# Roadside assistance resources
EMERGENCY_CONTACTS = [
    {
        'service': 'EV Mobile Rapid Rescue & Flatbed Towing',
        'contact': '1800-209-7979',
        'type': '24/7 Roadside Assistance',
        'description': 'Flatbed towing to nearest fast-charger, 25kW DC mobile rescue van dispatch.'
    },
    {
        'service': 'National Emergency Road Service',
        'contact': '112',
        'type': 'Emergency Services',
        'description': 'National unified emergency helpline for highway accidents or stranded motorists.'
    },
    {
        'service': 'EV Highway Breakdown Patrol',
        'contact': '1033',
        'type': 'Highway Authority (NHAI)',
        'description': 'Tollway ambulance, route safety, and mechanical recovery assistance.'
    }
]

SAFETY_TIPS = [
    'Turn off cabin air conditioning, heater, and seat warmers immediately to save up to 15-20% battery energy.',
    'Switch vehicle driving mode to Eco Mode and maintain a smooth, steady cruising speed of 45-60 km/h.',
    'Enable maximum regenerative braking (B mode or Regen Level 3) when slowing down.',
    'Close windows at highway speeds to decrease aerodynamic drag.',
    'Turn hazard warning lights on if battery drops below 5% and pull over into the emergency shoulder safely.'
]

def get_driving_route(lat1, lon1, lat2, lon2):
    url = f'{Config.OSRM_BASE_URL}/route/v1/driving/{lon1},{lat1};{lon2},{lat2}?overview=false'
    try:
        resp = requests.get(url, timeout=2.0)
        if resp.status_code == 200:
            data = resp.json()
            if data.get('routes'):
                route = data['routes'][0]
                dist_km = round(route['distance'] / 1000.0, 2)
                duration_min = round(route['duration'] / 60.0, 1)
                return dist_km, duration_min, True
    except Exception:
        pass
    
    # Fallback to Haversine with 1.25 urban road winding factor
    h_dist = haversine_distance(lat1, lon1, lat2, lon2)
    driving_est = round(h_dist * 1.25, 2)
    duration_est = round((driving_est / 40.0) * 60, 1) # Assumes 40 km/h city/suburb speed
    return driving_est, duration_est, False

@emergency_bp.route('/assist', methods=['POST'])
def emergency_assist():
    data = request.get_json() or {}
    user_lat = data.get('lat')
    user_lng = data.get('lng')
    battery_pct = data.get('battery_pct')
    range_km = data.get('vehicle_range_km')
    safety_margin_pct = float(data.get('safety_margin_pct', 15.0)) # 15% reserve buffer

    if user_lat is None or user_lng is None:
        return jsonify({'error': 'Current latitude and longitude are required'}), 400

    try:
        user_lat = float(user_lat)
        user_lng = float(user_lng)
        battery_pct = float(battery_pct) if battery_pct is not None else 15.0
        
        # If range_km not explicitly provided, calculate from battery capacity
        if range_km is None:
            capacity_kwh = float(data.get('battery_capacity_kwh', 40.0))
            efficiency_wh_km = float(data.get('efficiency_wh_km', 140.0)) # ~140 Wh/km
            remaining_kwh = capacity_kwh * (battery_pct / 100.0)
            range_km = round((remaining_kwh * 1000.0) / efficiency_wh_km, 1)
        else:
            range_km = float(range_km)
    except ValueError:
        return jsonify({'error': 'Invalid numerical inputs'}), 400

    # Effective safe range after deducting reserve buffer
    effective_range_km = round(range_km * (1.0 - (safety_margin_pct / 100.0)), 1)

    with get_db() as conn:
        stations = conn.execute(
            'SELECT * FROM charging_stations WHERE status = \'operational\''
        ).fetchall()

    station_evaluations = []
    
    for row in stations:
        st = dict(row)
        st['connector_types'] = json.loads(st['connector_types']) if isinstance(st['connector_types'], str) else st['connector_types']
        st['facilities'] = json.loads(st['facilities']) if isinstance(st['facilities'], str) else st['facilities']
        
        # Routing distance
        dist_km, duration_min, is_real_route = get_driving_route(
            user_lat, user_lng, st['latitude'], st['longitude']
        )

        st['distance_km'] = dist_km
        st['estimated_drive_min'] = duration_min
        st['route_type'] = 'OSRM driving route' if is_real_route else 'Estimated road distance (Haversine winding)'

        # Battery consumption estimation to reach this station
        est_battery_used_pct = round((dist_km / max(1.0, range_km)) * battery_pct, 1)
        st['estimated_battery_used_pct'] = est_battery_used_pct
        st['estimated_arrival_battery_pct'] = max(0.0, round(battery_pct - est_battery_used_pct, 1))

        # Reachability classification
        if dist_km <= effective_range_km:
            st['reachability'] = 'reachable'
            st['reachability_label'] = 'Safely Reachable'
            st['reachability_color'] = '#10b981' # Green
            # Score formula: closer is better, higher power is better, available ports bonus
            score = (100.0 - (dist_km / max(1.0, effective_range_km) * 50.0)) + (st['power_kw'] * 0.2) + (st['available_ports'] * 3.0)
            st['priority_score'] = round(score, 1)
        elif dist_km <= range_km:
            st['reachability'] = 'risky'
            st['reachability_label'] = 'Risky / Low Reserve'
            st['reachability_color'] = '#f59e0b' # Amber
            score = (50.0 - (dist_km / max(1.0, range_km) * 30.0)) + (st['power_kw'] * 0.1)
            st['priority_score'] = round(score, 1)
        else:
            st['reachability'] = 'unreachable'
            st['reachability_label'] = 'Out of Range'
            st['reachability_color'] = '#ef4444' # Red
            st['priority_score'] = 0.0

        station_evaluations.append(st)

    # Sort: reachable first by priority score, then risky by distance, then unreachable
    reachable_stations = [s for s in station_evaluations if s['reachability'] == 'reachable']
    reachable_stations.sort(key=lambda x: x['priority_score'], reverse=True)

    risky_stations = [s for s in station_evaluations if s['reachability'] == 'risky']
    risky_stations.sort(key=lambda x: x['distance_km'])

    unreachable_stations = [s for s in station_evaluations if s['reachability'] == 'unreachable']
    unreachable_stations.sort(key=lambda x: x['distance_km'])

    ranked_stations = reachable_stations + risky_stations + unreachable_stations[:5]

    has_safe_station = len(reachable_stations) > 0

    return jsonify({
        'user_state': {
            'lat': user_lat,
            'lng': user_lng,
            'battery_pct': battery_pct,
            'nominal_range_km': range_km,
            'safety_margin_pct': safety_margin_pct,
            'effective_range_km': effective_range_km
        },
        'status': 'safe' if has_safe_station else ('warning' if len(risky_stations) > 0 else 'critical'),
        'alert_message': (
            f'{len(reachable_stations)} stations safely within your {effective_range_km} km reserve radius.'
            if has_safe_station else
            'CRITICAL WARNING: No charging station is within your safe reserve buffer! Roadside assistance recommended.'
        ),
        'reachable_count': len(reachable_stations),
        'risky_count': len(risky_stations),
        'recommended_station': reachable_stations[0] if reachable_stations else (risky_stations[0] if risky_stations else None),
        'stations': ranked_stations,
        'emergency_contacts': EMERGENCY_CONTACTS,
        'energy_saving_tips': SAFETY_TIPS,
        'disclaimer': 'Software simulation only. Does not contact emergency services automatically.'
    }), 200
