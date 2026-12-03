import datetime
import random
import json
from flask import Blueprint, request, jsonify, g
from backend.database import get_db
from backend.auth import jwt_required

booking_bp = Blueprint('bookings', __name__)

def add_minutes_to_time(time_str: str, minutes: int) -> str:
    h, m = map(int, time_str.split(':'))
    dt = datetime.datetime(2026, 1, 1, h, m) + datetime.timedelta(minutes=minutes)
    return dt.strftime('%H:%M')

@booking_bp.route('', methods=['POST'])
@jwt_required
def create_booking():
    user = g.current_user
    data = request.get_json() or {}
    
    station_id = data.get('station_id')
    connector_type = data.get('connector_type')
    booking_date = data.get('booking_date') # YYYY-MM-DD
    start_time = data.get('start_time')     # HH:MM
    duration_min = int(data.get('duration_min', 60))

    if not all([station_id, connector_type, booking_date, start_time]):
        return jsonify({'error': 'station_id, connector_type, booking_date, and start_time are required'}), 400

    # Validate duration
    if duration_min not in [30, 45, 60, 90, 120]:
        return jsonify({'error': 'Duration must be 30, 45, 60, 90, or 120 minutes'}), 400

    # Validate date
    try:
        b_date = datetime.date.fromisoformat(booking_date)
        if b_date < datetime.date.today():
            return jsonify({'error': 'Cannot book slots in the past'}), 400
    except ValueError:
        return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400

    end_time = add_minutes_to_time(start_time, duration_min)

    with get_db() as conn:
        # Check station exists
        station = conn.execute('SELECT * FROM charging_stations WHERE id = ?', (station_id,)).fetchone()
        if not station:
            return jsonify({'error': 'Charging station not found'}), 404

        connectors = json.loads(station['connector_types']) if isinstance(station['connector_types'], str) else station['connector_types']
        if connector_type not in connectors:
            return jsonify({'error': f'Connector {connector_type} not supported by this station'}), 400

        # Max allowed concurrent sessions for this connector type
        # For realistic simulation, allocate a proportion of total_ports (at least 2 per connector)
        port_limit = max(1, station['total_ports'] // max(1, len(connectors)))

        # Check overlapping bookings
        overlap_query = '''
            SELECT COUNT(*) as overlap_count FROM bookings
            WHERE station_id = ?
              AND booking_date = ?
              AND connector_type = ?
              AND status = 'confirmed'
              AND (start_time < ? AND end_time > ?)
        '''
        overlap_result = conn.execute(overlap_query, (
            station_id, booking_date, connector_type, end_time, start_time
        )).fetchone()

        overlap_count = overlap_result['overlap_count']

        if overlap_count >= port_limit:
            # Suggest alternative slots
            alt_hours = []
            cur_h = int(start_time.split(':')[0])
            for offset in [-2, -1, 1, 2]:
                cand_h = cur_h + offset
                if 6 <= cand_h <= 22:
                    alt_hours.append(f'{cand_h:02d}:00')

            return jsonify({
                'error': f'Slot {start_time} - {end_time} is fully booked for connector {connector_type}.',
                'station_name': station['name'],
                'suggested_alternative_times': alt_hours,
                'max_ports': port_limit,
                'current_booked': overlap_count
            }), 409

        # Estimated cost
        # Power dispensed approx = power_kw * (duration / 60) * 0.85
        est_energy = round(station['power_kw'] * (duration_min / 60.0) * 0.85, 2)
        total_price = round(est_energy * station['pricing_per_kwh'], 2)

        booking_ref = f'EVB-{random.randint(100000, 999999)}'

        cursor = conn.execute('''
            INSERT INTO bookings (
                user_id, station_id, connector_type, booking_date,
                start_time, end_time, duration_min, total_price, status, booking_ref
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)
        ''', (
            user['id'], station_id, connector_type, booking_date,
            start_time, end_time, duration_min, total_price, booking_ref
        ))
        booking_id = cursor.lastrowid

    return jsonify({
        'message': 'Charging slot booked successfully!',
        'booking': {
            'id': booking_id,
            'booking_ref': booking_ref,
            'station_name': station['name'],
            'station_address': station['address'],
            'connector_type': connector_type,
            'booking_date': booking_date,
            'start_time': start_time,
            'end_time': end_time,
            'duration_min': duration_min,
            'estimated_energy_kwh': est_energy,
            'total_price': total_price,
            'status': 'confirmed',
            'disclaimer': 'Demonstration reservation for university project showcase.'
        }
    }), 201

@booking_bp.route('/my', methods=['GET'])
@jwt_required
def get_user_bookings():
    user = g.current_user
    with get_db() as conn:
        rows = conn.execute('''
            SELECT b.*, s.name as station_name, s.address as station_address, s.city, s.power_kw
            FROM bookings b
            JOIN charging_stations s ON b.station_id = s.id
            WHERE b.user_id = ?
            ORDER BY b.booking_date DESC, b.start_time DESC
        ''', (user['id'],)).fetchall()

    bookings = []
    for r in rows:
        b = dict(r)
        b['disclaimer'] = 'Academic demonstration record'
        bookings.append(b)

    return jsonify({
        'total': len(bookings),
        'bookings': bookings
    }), 200

@booking_bp.route('/<int:booking_id>/cancel', methods=['POST'])
@jwt_required
def cancel_booking(booking_id):
    user = g.current_user
    with get_db() as conn:
        booking = conn.execute('SELECT * FROM bookings WHERE id = ?', (booking_id,)).fetchone()
        if not booking:
            return jsonify({'error': 'Booking not found'}), 404

        # Allow user to cancel their own booking, or admin to cancel any
        if booking['user_id'] != user['id'] and user['role'] != 'admin':
            return jsonify({'error': 'Unauthorized to cancel this booking'}), 403

        if booking['status'] == 'cancelled':
            return jsonify({'error': 'Booking is already cancelled'}), 400

        conn.execute('UPDATE bookings SET status = \'cancelled\' WHERE id = ?', (booking_id,))

    return jsonify({
        'message': 'Booking cancelled successfully. Charging slot released.',
        'booking_id': booking_id,
        'status': 'cancelled'
    }), 200
