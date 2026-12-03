import sqlite3
import json
import os
from contextlib import contextmanager
from backend.config import Config

SCHEMA_SQL = '''
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user', -- 'user' or 'admin'
    vehicle_model TEXT,
    battery_capacity_kwh REAL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS charging_stations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    operator TEXT NOT NULL,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    connector_types TEXT NOT NULL, -- JSON array: ['CCS2', 'Type 2', 'CHAdeMO']
    power_kw REAL NOT NULL DEFAULT 50.0,
    pricing_per_kwh REAL NOT NULL DEFAULT 16.5,
    total_ports INTEGER NOT NULL DEFAULT 4,
    available_ports INTEGER NOT NULL DEFAULT 4,
    facilities TEXT NOT NULL DEFAULT '[]', -- JSON array: ['Restroom', 'Cafe', 'Wi-Fi']
    is_demo INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'operational', -- 'operational', 'maintenance', 'offline'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    station_id INTEGER NOT NULL,
    connector_type TEXT NOT NULL,
    booking_date TEXT NOT NULL, -- YYYY-MM-DD
    start_time TEXT NOT NULL,   -- HH:MM (24-hour)
    end_time TEXT NOT NULL,     -- HH:MM (24-hour)
    duration_min INTEGER NOT NULL DEFAULT 60,
    total_price REAL NOT NULL DEFAULT 0.0,
    status TEXT NOT NULL DEFAULT 'confirmed', -- 'confirmed', 'cancelled', 'completed'
    booking_ref TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(station_id) REFERENCES charging_stations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS charging_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    station_id INTEGER NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    energy_kwh REAL NOT NULL,
    duration_min INTEGER NOT NULL,
    user_rating REAL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(station_id) REFERENCES charging_stations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS charging_prices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    station_id INTEGER UNIQUE NOT NULL,
    base_rate_per_kwh REAL NOT NULL DEFAULT 15.0,
    peak_rate_per_kwh REAL NOT NULL DEFAULT 22.0,
    peak_hours_start TEXT NOT NULL DEFAULT '17:00',
    peak_hours_end TEXT NOT NULL DEFAULT '22:00',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(station_id) REFERENCES charging_stations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS prediction_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    station_id INTEGER NOT NULL,
    target_date TEXT NOT NULL,
    target_hour INTEGER NOT NULL,
    predicted_demand_level TEXT NOT NULL,
    predicted_sessions REAL NOT NULL,
    utilization_pct REAL NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(station_id) REFERENCES charging_stations(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_station_city ON charging_stations(city);
CREATE INDEX IF NOT EXISTS idx_station_coords ON charging_stations(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_booking_slot ON bookings(station_id, booking_date, status);
'''

def get_connection(db_path=None):
    if db_path is None:
        db_path = Config.DATABASE_PATH
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON;')
    return conn

@contextmanager
def get_db(db_path=None):
    conn = get_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

def init_db(db_path=None):
    with get_db(db_path) as conn:
        conn.executescript(SCHEMA_SQL)
    print(f'Database initialized at {db_path or Config.DATABASE_PATH}')

if __name__ == '__main__':
    init_db()
