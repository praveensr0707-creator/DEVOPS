import jwt
import datetime
from functools import wraps
from flask import request, jsonify, g
from werkzeug.security import generate_password_hash, check_password_hash
import sys
from pathlib import Path

# Ensure root directory is in sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from backend.config import Config
from backend.database import get_db

def hash_password(password: str) -> str:
    return generate_password_hash(password, method='pbkdf2:sha256', salt_length=16)

def verify_password(password: str, password_hash: str) -> bool:
    return check_password_hash(password_hash, password)

def generate_token(user_id: int, email: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'role': role,
        'exp': datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=Config.JWT_EXPIRATION_HOURS),
        'iat': datetime.datetime.now(datetime.timezone.utc)
    }
    return jwt.encode(payload, Config.SECRET_KEY, algorithm='HS256')

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, Config.SECRET_KEY, algorithms=['HS256'])
    except jwt.ExpiredSignatureError:
        return {'error': 'Token has expired'}
    except jwt.InvalidTokenError:
        return {'error': 'Invalid authentication token'}

def jwt_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return jsonify({'error': 'Authorization header is missing'}), 401
        
        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != 'bearer':
            return jsonify({'error': 'Authorization header must be Bearer token'}), 401
        
        token = parts[1]
        decoded = decode_token(token)
        if 'error' in decoded:
            return jsonify({'error': decoded['error']}), 401
        
        # Verify user still exists in DB
        with get_db() as conn:
            user = conn.execute(
                'SELECT id, name, email, role, vehicle_model, battery_capacity_kwh FROM users WHERE id = ?',
                (decoded['user_id'],)
            ).fetchone()
            if not user:
                return jsonify({'error': 'User account not found'}), 401
            g.current_user = dict(user)
        
        return f(*args, **kwargs)
    return decorated

def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return jsonify({'error': 'Authorization header is missing'}), 401
        
        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != 'bearer':
            return jsonify({'error': 'Authorization header must be Bearer token'}), 401
        
        token = parts[1]
        decoded = decode_token(token)
        if 'error' in decoded:
            return jsonify({'error': decoded['error']}), 401
        
        if decoded.get('role') != 'admin':
            return jsonify({'error': 'Administrator privileges required'}), 403
        
        with get_db() as conn:
            user = conn.execute(
                'SELECT id, name, email, role FROM users WHERE id = ?',
                (decoded['user_id'],)
            ).fetchone()
            if not user or user['role'] != 'admin':
                return jsonify({'error': 'Admin access revoked'}), 403
            g.current_user = dict(user)
            
        return f(*args, **kwargs)
    return decorated
