import json
import math
import requests
from flask import Blueprint, request, jsonify
from backend.database import get_db
from backend.config import Config

station_bp = Blueprint('stations', __name__)

def haversine_distance(lat1, lon1, lat2, lon2):
    R = 6371.0 # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2.0) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2.0) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 2)

def generate_interpolated_route(lat1, lon1, lat2, lon2, num_points=35):
    """Generate realistic road-like curved waypoints between two coordinates."""
    points = []
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    dist = math.sqrt(dlat * dlat + dlon * dlon)
    
    if dist > 0:
        perp_lat = -dlon / dist
        perp_lon = dlat / dist
    else:
        perp_lat, perp_lon = 0, 0

    for i in range(num_points + 1):
        t = i / float(num_points)
        base_lat = lat1 + t * dlat
        base_lon = lon1 + t * dlon
        
        curve1 = math.sin(t * math.pi) * 0.003
        curve2 = math.sin(t * math.pi * 3) * 0.0012
        offset = curve1 + curve2
        
        pt_lat = round(base_lat + offset * perp_lat, 6)
        pt_lon = round(base_lon + offset * perp_lon, 6)
        points.append([pt_lat, pt_lon])
    
    points[0] = [lat1, lon1]
    points[-1] = [lat2, lon2]
    return points

@station_bp.route('', methods=['GET'])
def list_stations():
    city = request.args.get('city', '').strip()
    connector = request.args.get('connector', '').strip()
    min_power = request.args.get('min_power', type=float)
    search = request.args.get('search', '').strip().lower()
    user_lat = request.args.get('lat', type=float)
    user_lng = request.args.get('lng', type=float)
    radius_km = request.args.get('radius_km', default=50.0, type=float)

    query = 'SELECT * FROM charging_stations WHERE status != ?'
    params = ['offline']

    if city:
        query += ' AND LOWER(city) = ?'
        params.append(city.lower())

    if min_power is not None:
        query += ' AND power_kw >= ?'
        params.append(min_power)

    with get_db() as conn:
        rows = conn.execute(query, params).fetchall()

    results = []
    for r in rows:
        st = dict(r)
        st['connector_types'] = json.loads(st['connector_types']) if isinstance(st['connector_types'], str) else st['connector_types']
        st['facilities'] = json.loads(st['facilities']) if isinstance(st['facilities'], str) else st['facilities']
        
        # Filter by connector type
        if connector and connector not in st['connector_types']:
            continue

        # Filter by keyword search
        if search:
            combined_text = f"{st['name']} {st['address']} {st['operator']} {st['city']}".lower()
            if search not in combined_text:
                continue

        # Compute distance if user coordinates provided
        if user_lat is not None and user_lng is not None:
            dist = haversine_distance(user_lat, user_lng, st['latitude'], st['longitude'])
            if dist > radius_km:
                continue
            st['distance_km'] = dist
        else:
            st['distance_km'] = None

        st['disclaimer'] = 'Academic demonstration record. Live connector availability simulated.'
        results.append(st)

    if user_lat is not None and user_lng is not None:
        results.sort(key=lambda x: x['distance_km'])

    # Distinct cities for frontend quick-select
    with get_db() as conn:
        cities = [c['city'] for c in conn.execute('SELECT DISTINCT city FROM charging_stations ORDER BY city').fetchall()]

    return jsonify({
        'total': len(results),
        'cities': cities,
        'stations': results
    }), 200

@station_bp.route('/route', methods=['GET'])
def get_driving_route():
    start_lat = request.args.get('start_lat', type=float)
    start_lng = request.args.get('start_lng', type=float)
    end_lat = request.args.get('end_lat', type=float)
    end_lng = request.args.get('end_lng', type=float)

    if None in (start_lat, start_lng, end_lat, end_lng):
        return jsonify({'error': 'start_lat, start_lng, end_lat, end_lng are required'}), 400

    # Try OSRM routing service
    osrm_url = f"{Config.OSRM_BASE_URL}/route/v1/driving/{start_lng},{start_lat};{end_lng},{end_lat}?overview=full&geometries=geojson"
    try:
        resp = requests.get(osrm_url, timeout=2.5)
        if resp.status_code == 200:
            data = resp.json()
            if data.get('routes') and len(data['routes']) > 0:
                route = data['routes'][0]
                # OSRM coordinates are [lng, lat], convert to [lat, lng] for Leaflet
                geo_coords = [[pt[1], pt[0]] for pt in route['geometry']['coordinates']]
                dist_km = round(route['distance'] / 1000.0, 2)
                duration_min = round(route['duration'] / 60.0, 1)
                return jsonify({
                    'coordinates': geo_coords,
                    'distance_km': dist_km,
                    'duration_min': duration_min,
                    'source': 'OSRM'
                }), 200
    except Exception:
        pass

    # Fallback to realistic interpolated path
    h_dist = haversine_distance(start_lat, start_lng, end_lat, end_lng)
    road_dist = round(h_dist * 1.22, 2)
    duration_min = round((road_dist / 42.0) * 60, 1)
    coords = generate_interpolated_route(start_lat, start_lng, end_lat, end_lng, num_points=max(25, int(road_dist * 6)))

    return jsonify({
        'coordinates': coords,
        'distance_km': road_dist,
        'duration_min': duration_min,
        'source': 'Interpolated'
    }), 200

@station_bp.route('/<int:station_id>', methods=['GET'])
def get_station_details(station_id):
    with get_db() as conn:
        row = conn.execute('SELECT * FROM charging_stations WHERE id = ?', (station_id,)).fetchone()
        if not row:
            return jsonify({'error': 'Charging station not found'}), 404
        
        station = dict(row)
        station['connector_types'] = json.loads(station['connector_types']) if isinstance(station['connector_types'], str) else station['connector_types']
        station['facilities'] = json.loads(station['facilities']) if isinstance(station['facilities'], str) else station['facilities']

        # Get tariff breakdown
        price_row = conn.execute('SELECT * FROM charging_prices WHERE station_id = ?', (station_id,)).fetchone()
        if price_row:
            station['pricing_details'] = dict(price_row)
        else:
            station['pricing_details'] = {
                'base_rate_per_kwh': station['pricing_per_kwh'],
                'peak_rate_per_kwh': round(station['pricing_per_kwh'] * 1.35, 1),
                'peak_hours_start': '18:00',
                'peak_hours_end': '22:00'
            }

    station['disclaimer'] = 'Academic demonstration record. Live connector availability simulated.'
    return jsonify({'station': station}), 200

@station_bp.route('/<int:station_id>/alternatives', methods=['GET'])
def get_alternative_stations(station_id):
    with get_db() as conn:
        main_station = conn.execute('SELECT * FROM charging_stations WHERE id = ?', (station_id,)).fetchone()
        if not main_station:
            return jsonify({'error': 'Station not found'}), 404

        city = main_station['city']
        alternatives = conn.execute('''
            SELECT * FROM charging_stations
            WHERE city = ? AND id != ? AND status = 'operational'
            ORDER BY available_ports DESC, power_kw DESC
            LIMIT 3
        ''', (city, station_id)).fetchall()

        alt_list = []
        for a in alternatives:
            item = dict(a)
            item['connector_types'] = json.loads(item['connector_types'])
            item['facilities'] = json.loads(item['facilities'])
            item['distance_from_target_km'] = haversine_distance(
                main_station['latitude'], main_station['longitude'],
                item['latitude'], item['longitude']
            )
            item['disclaimer'] = 'Demonstration record'
            alt_list.append(item)

    return jsonify({
        'target_station': main_station['name'],
        'alternatives': alt_list
    }), 200