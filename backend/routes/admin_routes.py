import json
from flask import Blueprint, request, jsonify, g
from backend.database import get_db
from backend.auth import admin_required
from backend.ml.train_model import train_and_evaluate
from backend.ml.model_service import DemandPredictionService
from backend.seed_data import seed_database

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/stats', methods=['GET'])
@admin_required
def get_admin_stats():
    with get_db() as conn:
        total_stations = conn.execute('SELECT COUNT(*) as count FROM charging_stations').fetchone()['count']
        operational_stations = conn.execute('SELECT COUNT(*) as count FROM charging_stations WHERE status = \'operational\'').fetchone()['count']
        total_users = conn.execute('SELECT COUNT(*) as count FROM users WHERE role = \'user\'').fetchone()['count']
        total_bookings = conn.execute('SELECT COUNT(*) as count FROM bookings').fetchone()['count']
        active_bookings = conn.execute('SELECT COUNT(*) as count FROM bookings WHERE status = \'confirmed\'').fetchone()['count']
        total_ports = conn.execute('SELECT SUM(total_ports) as total, SUM(available_ports) as avail FROM charging_stations').fetchone()
        
        # Recent bookings
        recent_bookings = conn.execute('''
            SELECT b.*, u.name as user_name, u.email as user_email, s.name as station_name
            FROM bookings b
            JOIN users u ON b.user_id = u.id
            JOIN charging_stations s ON b.station_id = s.id
            ORDER BY b.created_at DESC
            LIMIT 10
        ''').fetchall()

    tot_p = total_ports['total'] or 0
    avail_p = total_ports['avail'] or 0
    utilization_pct = round(((tot_p - avail_p) / max(1, tot_p)) * 100, 1)

    return jsonify({
        'overview': {
            'total_stations': total_stations,
            'operational_stations': operational_stations,
            'total_users': total_users,
            'total_bookings': total_bookings,
            'active_bookings': active_bookings,
            'total_ports': tot_p,
            'available_ports': avail_p,
            'system_utilization_pct': utilization_pct
        },
        'recent_bookings': [dict(b) for b in recent_bookings]
    }), 200

@admin_bp.route('/stations', methods=['POST'])
@admin_required
def add_station():
    data = request.get_json() or {}
    name = (data.get('name') or '').strip()
    operator = (data.get('operator') or '').strip()
    address = (data.get('address') or '').strip()
    city = (data.get('city') or '').strip()
    state = (data.get('state') or '').strip()
    
    try:
        lat = float(data.get('latitude'))
        lng = float(data.get('longitude'))
        power_kw = float(data.get('power_kw', 50.0))
        pricing = float(data.get('pricing_per_kwh', 18.0))
        total_ports = int(data.get('total_ports', 4))
        available_ports = int(data.get('available_ports', total_ports))
    except (ValueError, TypeError):
        return jsonify({'error': 'Invalid numerical fields'}), 400

    if not all([name, operator, address, city]):
        return jsonify({'error': 'Name, operator, address, and city are required'}), 400

    connector_types = data.get('connector_types', ['CCS2', 'Type 2'])
    facilities = data.get('facilities', ['Restroom', 'Wi-Fi'])

    with get_db() as conn:
        cursor = conn.execute('''
            INSERT INTO charging_stations (
                name, operator, address, city, state, latitude, longitude,
                connector_types, power_kw, pricing_per_kwh, total_ports,
                available_ports, facilities, is_demo, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'operational')
        ''', (
            name, operator, address, city, state, lat, lng,
            json.dumps(connector_types), power_kw, pricing, total_ports,
            available_ports, json.dumps(facilities)
        ))
        station_id = cursor.lastrowid

        # Insert base tariff
        conn.execute('''
            INSERT INTO charging_prices (station_id, base_rate_per_kwh, peak_rate_per_kwh)
            VALUES (?, ?, ?)
        ''', (station_id, pricing, round(pricing * 1.35, 1)))

    return jsonify({
        'message': 'Station added successfully',
        'station_id': station_id
    }), 201

@admin_bp.route('/stations/<int:station_id>', methods=['PUT'])
@admin_required
def update_station(station_id):
    data = request.get_json() or {}
    with get_db() as conn:
        st = conn.execute('SELECT * FROM charging_stations WHERE id = ?', (station_id,)).fetchone()
        if not st:
            return jsonify({'error': 'Station not found'}), 404

        name = data.get('name', st['name'])
        operator = data.get('operator', st['operator'])
        address = data.get('address', st['address'])
        city = data.get('city', st['city'])
        state = data.get('state', st['state'])
        power_kw = float(data.get('power_kw', st['power_kw']))
        pricing = float(data.get('pricing_per_kwh', st['pricing_per_kwh']))
        total_ports = int(data.get('total_ports', st['total_ports']))
        available_ports = int(data.get('available_ports', st['available_ports']))
        status = data.get('status', st['status'])
        
        connector_types = json.dumps(data.get('connector_types')) if 'connector_types' in data else st['connector_types']
        facilities = json.dumps(data.get('facilities')) if 'facilities' in data else st['facilities']

        conn.execute('''
            UPDATE charging_stations SET
                name = ?, operator = ?, address = ?, city = ?, state = ?,
                power_kw = ?, pricing_per_kwh = ?, total_ports = ?,
                available_ports = ?, status = ?, connector_types = ?, facilities = ?
            WHERE id = ?
        ''', (
            name, operator, address, city, state,
            power_kw, pricing, total_ports, available_ports,
            status, connector_types, facilities, station_id
        ))

    return jsonify({'message': 'Station updated successfully'}), 200

@admin_bp.route('/stations/<int:station_id>', methods=['DELETE'])
@admin_required
def delete_station(station_id):
    with get_db() as conn:
        conn.execute('DELETE FROM charging_stations WHERE id = ?', (station_id,))
    return jsonify({'message': 'Station deleted successfully'}), 200

@admin_bp.route('/bookings', methods=['GET'])
@admin_required
def get_all_bookings():
    status = request.args.get('status')
    query = '''
        SELECT b.*, u.name as user_name, u.email as user_email, s.name as station_name, s.city
        FROM bookings b
        JOIN users u ON b.user_id = u.id
        JOIN charging_stations s ON b.station_id = s.id
    '''
    params = []
    if status:
        query += ' WHERE b.status = ?'
        params.append(status)
    query += ' ORDER BY b.booking_date DESC, b.start_time DESC'

    with get_db() as conn:
        rows = conn.execute(query, params).fetchall()

    return jsonify({'total': len(rows), 'bookings': [dict(r) for r in rows]}), 200

@admin_bp.route('/prices/<int:station_id>', methods=['PUT'])
@admin_required
def update_price(station_id):
    data = request.get_json() or {}
    base_rate = float(data.get('base_rate_per_kwh', 18.0))
    peak_rate = float(data.get('peak_rate_per_kwh', 24.0))
    peak_start = data.get('peak_hours_start', '18:00')
    peak_end = data.get('peak_hours_end', '22:00')

    with get_db() as conn:
        conn.execute('''
            INSERT OR REPLACE INTO charging_prices (
                station_id, base_rate_per_kwh, peak_rate_per_kwh, peak_hours_start, peak_hours_end
            ) VALUES (?, ?, ?, ?, ?)
        ''', (station_id, base_rate, peak_rate, peak_start, peak_end))
        
        # Also sync station pricing_per_kwh
        conn.execute('UPDATE charging_stations SET pricing_per_kwh = ? WHERE id = ?', (base_rate, station_id))

    return jsonify({'message': 'Station pricing updated successfully'}), 200

@admin_bp.route('/retrain-model', methods=['POST'])
@admin_required
def trigger_retrain():
    metadata = train_and_evaluate()
    service = DemandPredictionService.get_instance()
    service.load()
    return jsonify({
        'message': 'Random Forest Model retrained successfully and reloaded into memory!',
        'metrics': metadata.get('metrics', {}),
        'total_samples': metadata.get('total_samples', 0)
    }), 200

@admin_bp.route('/reset-demo-data', methods=['POST'])
@admin_required
def reset_demo_data():
    seed_database()
    return jsonify({'message': 'Demonstration datasets reset successfully'}), 200
