import re
from flask import Blueprint, request, jsonify, g
from backend.database import get_db
from backend.auth import hash_password, verify_password, generate_token, jwt_required

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    vehicle_model = (data.get('vehicle_model') or '').strip()
    battery_capacity_kwh = data.get('battery_capacity_kwh')

    if not name or not email or not password:
        return jsonify({'error': 'Name, email, and password are required'}), 400

    if not re.match(r'[^@]+@[^@]+\.[^@]+', email):
        return jsonify({'error': 'Invalid email address format'}), 400

    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters long'}), 400

    try:
        if battery_capacity_kwh is not None:
            battery_capacity_kwh = float(battery_capacity_kwh)
    except ValueError:
        battery_capacity_kwh = None

    password_hash = hash_password(password)

    with get_db() as conn:
        existing = conn.execute('SELECT id FROM users WHERE email = ?', (email,)).fetchone()
        if existing:
            return jsonify({'error': 'An account with this email already exists'}), 409

        cursor = conn.execute('''
            INSERT INTO users (name, email, password_hash, role, vehicle_model, battery_capacity_kwh)
            VALUES (?, ?, ?, 'user', ?, ?)
        ''', (name, email, password_hash, vehicle_model or 'Standard EV', battery_capacity_kwh or 40.0))
        user_id = cursor.lastrowid

    token = generate_token(user_id, email, 'user')
    return jsonify({
        'message': 'Account registered successfully',
        'token': token,
        'user': {
            'id': user_id,
            'name': name,
            'email': email,
            'role': 'user',
            'vehicle_model': vehicle_model or 'Standard EV',
            'battery_capacity_kwh': battery_capacity_kwh or 40.0
        }
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400

    with get_db() as conn:
        user = conn.execute('''
            SELECT id, name, email, password_hash, role, vehicle_model, battery_capacity_kwh
            FROM users WHERE email = ?
        ''', (email,)).fetchone()

    if not user or not verify_password(password, user['password_hash']):
        return jsonify({'error': 'Invalid email or password'}), 401

    token = generate_token(user['id'], user['email'], user['role'])
    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': {
            'id': user['id'],
            'name': user['name'],
            'email': user['email'],
            'role': user['role'],
            'vehicle_model': user['vehicle_model'],
            'battery_capacity_kwh': user['battery_capacity_kwh']
        }
    }), 200

@auth_bp.route('/profile', methods=['GET'])
@jwt_required
def get_profile():
    user = g.current_user
    with get_db() as conn:
        booking_count = conn.execute(
            'SELECT COUNT(*) as count FROM bookings WHERE user_id = ?', (user['id'],)
        ).fetchone()['count']
    
    user_info = dict(user)
    user_info['total_bookings'] = booking_count
    return jsonify({'user': user_info}), 200

@auth_bp.route('/profile', methods=['PUT'])
@jwt_required
def update_profile():
    user = g.current_user
    data = request.get_json() or {}
    name = (data.get('name') or user['name']).strip()
    vehicle_model = (data.get('vehicle_model') or user.get('vehicle_model') or '').strip()
    battery_kwh = data.get('battery_capacity_kwh', user.get('battery_capacity_kwh'))

    try:
        battery_kwh = float(battery_kwh) if battery_kwh else None
    except ValueError:
        battery_kwh = user.get('battery_capacity_kwh')

    with get_db() as conn:
        conn.execute('''
            UPDATE users SET name = ?, vehicle_model = ?, battery_capacity_kwh = ?
            WHERE id = ?
        ''', (name, vehicle_model, battery_kwh, user['id']))

    return jsonify({
        'message': 'Profile updated successfully',
        'user': {
            'id': user['id'],
            'name': name,
            'email': user['email'],
            'role': user['role'],
            'vehicle_model': vehicle_model,
            'battery_capacity_kwh': battery_kwh
        }
    }), 200
