import json
import random
import datetime
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from backend.database import get_db, init_db
from backend.auth import hash_password

INITIAL_STATIONS = [
    # Bengaluru Hubs & Tech Parks
    {
        'name': 'Tata Power EZ Charge - Electronic City',
        'operator': 'Tata Power',
        'address': 'Phase 1, Hosur Road, Electronic City, Bengaluru',
        'city': 'Bengaluru',
        'state': 'Karnataka',
        'latitude': 12.8452,
        'longitude': 77.6602,
        'connector_types': ['CCS2', 'Type 2', 'GB/T'],
        'power_kw': 60.0,
        'pricing_per_kwh': 18.5,
        'total_ports': 6,
        'available_ports': 4,
        'facilities': ['Restroom', 'Cafe', 'Wi-Fi', '24/7 Access', 'Covered Parking']
    },
    {
        'name': 'Ather Grid - Koramangala 5th Block',
        'operator': 'Ather Energy',
        'address': '80 Feet Road, Near Sony World Signal, Koramangala, Bengaluru',
        'city': 'Bengaluru',
        'state': 'Karnataka',
        'latitude': 12.9345,
        'longitude': 77.6265,
        'connector_types': ['Type 2', 'Ather Fast'],
        'power_kw': 22.0,
        'pricing_per_kwh': 15.0,
        'total_ports': 4,
        'available_ports': 2,
        'facilities': ['Cafe', 'Shopping', 'Restroom']
    },
    {
        'name': 'Jio-bp pulse Fast Charger - Whitefield ITPL',
        'operator': 'Jio-bp pulse',
        'address': 'ITPL Main Road, Pattandur Agrahara, Whitefield, Bengaluru',
        'city': 'Bengaluru',
        'state': 'Karnataka',
        'latitude': 12.9863,
        'longitude': 77.7338,
        'connector_types': ['CCS2', 'CHAdeMO'],
        'power_kw': 120.0,
        'pricing_per_kwh': 21.0,
        'total_ports': 8,
        'available_ports': 5,
        'facilities': ['Restroom', 'Convenience Store', 'EV Lounge', '24/7 Access', 'Wi-Fi']
    },
    {
        'name': 'ChargeZone Supercharger - Indiranagar',
        'operator': 'ChargeZone',
        'address': '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru',
        'city': 'Bengaluru',
        'state': 'Karnataka',
        'latitude': 12.9719,
        'longitude': 77.6412,
        'connector_types': ['CCS2', 'Type 2'],
        'power_kw': 50.0,
        'pricing_per_kwh': 17.5,
        'total_ports': 4,
        'available_ports': 1,
        'facilities': ['Cafe', 'Wi-Fi', 'Valet Parking']
    },
    {
        'name': 'Statiq HyperCharge - MG Road Metro',
        'operator': 'Statiq',
        'address': 'MG Road Metro Station Parking, Sivanchetti Gardens, Bengaluru',
        'city': 'Bengaluru',
        'state': 'Karnataka',
        'latitude': 12.9756,
        'longitude': 77.6066,
        'connector_types': ['CCS2', 'GB/T'],
        'power_kw': 60.0,
        'pricing_per_kwh': 19.0,
        'total_ports': 6,
        'available_ports': 3,
        'facilities': ['Restroom', 'Metro Connectivity', '24/7 Access']
    },
    {
        'name': 'Shell Recharge - Hebbal Flyover',
        'operator': 'Shell Recharge',
        'address': 'Bellary Road, Near Esteem Mall, Hebbal, Bengaluru',
        'city': 'Bengaluru',
        'state': 'Karnataka',
        'latitude': 13.0358,
        'longitude': 77.5970,
        'connector_types': ['CCS2', 'Type 2', 'CHAdeMO'],
        'power_kw': 150.0,
        'pricing_per_kwh': 22.5,
        'total_ports': 8,
        'available_ports': 6,
        'facilities': ['Shell Select Deli', 'Clean Restrooms', 'Air & Water', 'Free Wi-Fi', '24/7 Access']
    },

    # Delhi NCR Hubs
    {
        'name': 'Tata Power EZ Charge - Connaught Place',
        'operator': 'Tata Power',
        'address': 'Outer Circle, Near Barakhamba Road, Connaught Place, New Delhi',
        'city': 'New Delhi',
        'state': 'Delhi',
        'latitude': 28.6315,
        'longitude': 77.2167,
        'connector_types': ['CCS2', 'Type 2', 'GB/T'],
        'power_kw': 60.0,
        'pricing_per_kwh': 18.0,
        'total_ports': 6,
        'available_ports': 3,
        'facilities': ['Restroom', 'Food Court', 'Metro Access', 'Wi-Fi']
    },
    {
        'name': 'Statiq Hub - Cyber City DLF Phase 2',
        'operator': 'Statiq',
        'address': 'Building 10 Parking, DLF Cyber City, Gurugram',
        'city': 'Gurugram',
        'state': 'Haryana',
        'latitude': 28.4950,
        'longitude': 77.0895,
        'connector_types': ['CCS2', 'CHAdeMO'],
        'power_kw': 120.0,
        'pricing_per_kwh': 20.0,
        'total_ports': 8,
        'available_ports': 5,
        'facilities': ['Cafe', 'EV Lounge', '24/7 Security', 'Restroom', 'Wi-Fi']
    },
    {
        'name': 'Kazam EV Fast Hub - Sector 18 Noida',
        'operator': 'Kazam',
        'address': 'Atta Market, Sector 18, Noida',
        'city': 'Noida',
        'state': 'Uttar Pradesh',
        'latitude': 28.5708,
        'longitude': 77.3261,
        'connector_types': ['CCS2', 'Type 2'],
        'power_kw': 50.0,
        'pricing_per_kwh': 17.0,
        'total_ports': 4,
        'available_ports': 2,
        'facilities': ['Shopping Mall', 'Restroom', 'Dining']
    },
    {
        'name': 'Jio-bp pulse - Aerocity Hospitality District',
        'operator': 'Jio-bp pulse',
        'address': 'Asset Area 4, Hospitality District, Aerocity, New Delhi',
        'city': 'New Delhi',
        'state': 'Delhi',
        'latitude': 28.5529,
        'longitude': 77.1216,
        'connector_types': ['CCS2', 'Type 2', 'CHAdeMO'],
        'power_kw': 150.0,
        'pricing_per_kwh': 23.0,
        'total_ports': 10,
        'available_ports': 7,
        'facilities': ['Hotel Lounges', 'Fine Dining', 'Restroom', '24/7 Security', 'Wi-Fi']
    },
    {
        'name': 'EESL Public EV Station - India Gate C-Hexagon',
        'operator': 'EESL',
        'address': 'Near National Stadium, C-Hexagon, India Gate, New Delhi',
        'city': 'New Delhi',
        'state': 'Delhi',
        'latitude': 28.6129,
        'longitude': 77.2295,
        'connector_types': ['GB/T', 'CCS2'],
        'power_kw': 30.0,
        'pricing_per_kwh': 14.5,
        'total_ports': 4,
        'available_ports': 2,
        'facilities': ['Public Park', 'Restroom']
    },

    # Mumbai & Navi Mumbai Hubs
    {
        'name': 'Tata Power Mega Charger - Bandra Kurla Complex',
        'operator': 'Tata Power',
        'address': 'G Block, BKC, Bandra East, Mumbai',
        'city': 'Mumbai',
        'state': 'Maharashtra',
        'latitude': 19.0657,
        'longitude': 72.8685,
        'connector_types': ['CCS2', 'Type 2', 'CHAdeMO'],
        'power_kw': 120.0,
        'pricing_per_kwh': 21.5,
        'total_ports': 8,
        'available_ports': 4,
        'facilities': ['Food Court', 'Coffee Shop', 'EV Lounge', 'Wi-Fi', '24/7 Security']
    },
    {
        'name': 'ChargeZone Hub - Lower Parel High Street Phoenix',
        'operator': 'ChargeZone',
        'address': 'Senapati Bapat Marg, Lower Parel, Mumbai',
        'city': 'Mumbai',
        'state': 'Maharashtra',
        'latitude': 18.9950,
        'longitude': 72.8242,
        'connector_types': ['CCS2', 'Type 2'],
        'power_kw': 60.0,
        'pricing_per_kwh': 19.5,
        'total_ports': 6,
        'available_ports': 2,
        'facilities': ['Shopping Mall', 'Multiplex', 'Restroom', 'Restaurants']
    },
    {
        'name': 'Jio-bp pulse - Vashi Palm Beach Road',
        'operator': 'Jio-bp pulse',
        'address': 'Sector 19A, Near Sanpada Bridge, Palm Beach Road, Navi Mumbai',
        'city': 'Navi Mumbai',
        'state': 'Maharashtra',
        'latitude': 19.0601,
        'longitude': 73.0042,
        'connector_types': ['CCS2', 'GB/T'],
        'power_kw': 60.0,
        'pricing_per_kwh': 18.0,
        'total_ports': 6,
        'available_ports': 5,
        'facilities': ['Convenience Store', 'Restroom', 'Air Filling', '24/7 Access']
    },
    {
        'name': 'Magenta EV Station - Andheri East Western Express Highway',
        'operator': 'ChargeGrid',
        'address': 'WEH Metro Station, Andheri East, Mumbai',
        'city': 'Mumbai',
        'state': 'Maharashtra',
        'latitude': 19.1197,
        'longitude': 72.8464,
        'connector_types': ['CCS2', 'Type 2'],
        'power_kw': 50.0,
        'pricing_per_kwh': 17.5,
        'total_ports': 4,
        'available_ports': 1,
        'facilities': ['Restroom', 'Metro Access', 'Snack Bar']
    },

    # Pune Hubs & Expressway
    {
        'name': 'Tata Power EZ Charge - Hinjawadi Phase 1',
        'operator': 'Tata Power',
        'address': 'Rajiv Gandhi Infotech Park, Hinjawadi, Pune',
        'city': 'Pune',
        'state': 'Maharashtra',
        'latitude': 18.5912,
        'longitude': 73.7389,
        'connector_types': ['CCS2', 'Type 2', 'GB/T'],
        'power_kw': 60.0,
        'pricing_per_kwh': 18.0,
        'total_ports': 6,
        'available_ports': 3,
        'facilities': ['Food Court', 'ATM', 'Restroom', 'Wi-Fi']
    },
    {
        'name': 'Statiq Expressway Oasis - Mumbai-Pune Expressway Urse',
        'operator': 'Statiq',
        'address': 'Food Mall Km 84, Mumbai-Pune Expressway, Urse Toll Plaza',
        'city': 'Pune',
        'state': 'Maharashtra',
        'latitude': 18.7230,
        'longitude': 73.6620,
        'connector_types': ['CCS2', 'CHAdeMO'],
        'power_kw': 150.0,
        'pricing_per_kwh': 22.0,
        'total_ports': 8,
        'available_ports': 5,
        'facilities': ['Highway Food Mall', 'Restroom', 'Play Area', '24/7 Access', 'First Aid']
    },
    {
        'name': 'Ather Grid - FC Road Shivaji Nagar',
        'operator': 'Ather Energy',
        'address': 'Ferguson College Road, Shivaji Nagar, Pune',
        'city': 'Pune',
        'state': 'Maharashtra',
        'latitude': 18.5284,
        'longitude': 73.8415,
        'connector_types': ['Type 2'],
        'power_kw': 22.0,
        'pricing_per_kwh': 14.0,
        'total_ports': 4,
        'available_ports': 3,
        'facilities': ['Cafe', 'Bookstore', 'Restroom']
    },

    # Hyderabad Hubs
    {
        'name': 'Jio-bp pulse Supercharger - HITEC City Cyber Towers',
        'operator': 'Jio-bp pulse',
        'address': 'HITEC City Main Road, Madhapur, Hyderabad',
        'city': 'Hyderabad',
        'state': 'Telangana',
        'latitude': 17.4504,
        'longitude': 78.3808,
        'connector_types': ['CCS2', 'Type 2', 'CHAdeMO'],
        'power_kw': 120.0,
        'pricing_per_kwh': 20.5,
        'total_ports': 8,
        'available_ports': 4,
        'facilities': ['Restroom', 'EV Lounge', '24/7 Cafe', 'Wi-Fi']
    },
    {
        'name': 'Tata Power EZ Charge - Gachibowli Stadium Road',
        'operator': 'Tata Power',
        'address': 'Near Outer Ring Road Junction, Gachibowli, Hyderabad',
        'city': 'Hyderabad',
        'state': 'Telangana',
        'latitude': 17.4401,
        'longitude': 78.3489,
        'connector_types': ['CCS2', 'GB/T'],
        'power_kw': 60.0,
        'pricing_per_kwh': 17.5,
        'total_ports': 6,
        'available_ports': 2,
        'facilities': ['Restroom', 'Parking', 'Convenience Store']
    },
    {
        'name': 'ChargeZone Fast Station - Banjara Hills Road No 12',
        'operator': 'ChargeZone',
        'address': 'MLA Colony, Road No 12, Banjara Hills, Hyderabad',
        'city': 'Hyderabad',
        'state': 'Telangana',
        'latitude': 17.4156,
        'longitude': 78.4350,
        'connector_types': ['CCS2', 'Type 2'],
        'power_kw': 50.0,
        'pricing_per_kwh': 18.5,
        'total_ports': 4,
        'available_ports': 3,
        'facilities': ['Restaurant', 'Restroom', 'Wi-Fi']
    },

    # Chennai Hubs
    {
        'name': 'Tata Power EZ Charge - OMR IT Corridor',
        'operator': 'Tata Power',
        'address': 'Old Mahabalipuram Road, Navalur, Chennai',
        'city': 'Chennai',
        'state': 'Tamil Nadu',
        'latitude': 12.8465,
        'longitude': 80.2268,
        'connector_types': ['CCS2', 'Type 2', 'GB/T'],
        'power_kw': 60.0,
        'pricing_per_kwh': 18.0,
        'total_ports': 6,
        'available_ports': 3,
        'facilities': ['Restroom', 'Food Court', 'Covered Parking']
    },
    {
        'name': 'Shell Recharge - Guindy Kathipara Junction',
        'operator': 'Shell Recharge',
        'address': 'Mount Road, Near Kathipara Urban Square, Guindy, Chennai',
        'city': 'Chennai',
        'state': 'Tamil Nadu',
        'latitude': 13.0067,
        'longitude': 80.2023,
        'connector_types': ['CCS2', 'Type 2', 'CHAdeMO'],
        'power_kw': 150.0,
        'pricing_per_kwh': 22.0,
        'total_ports': 8,
        'available_ports': 6,
        'facilities': ['Shell Select Deli', 'EV Lounge', '24/7 Access', 'Restroom', 'Wi-Fi']
    },
    {
        'name': 'Relux Electric Fast Hub - Anna Nagar West',
        'operator': 'Relux Electric',
        'address': 'Second Avenue, Anna Nagar West, Chennai',
        'city': 'Chennai',
        'state': 'Tamil Nadu',
        'latitude': 13.0850,
        'longitude': 80.2101,
        'connector_types': ['CCS2', 'Type 2'],
        'power_kw': 50.0,
        'pricing_per_kwh': 17.0,
        'total_ports': 4,
        'available_ports': 2,
        'facilities': ['Restroom', 'Shopping Nearby', 'Coffee Bar']
    }
]

def seed_database():
    init_db()
    with get_db() as conn:
        # Check if users already exist
        admin = conn.execute('SELECT id FROM users WHERE email = ?', ('admin@evcharge.org',)).fetchone()
        if not admin:
            conn.execute('''
                INSERT INTO users (name, email, password_hash, role, vehicle_model, battery_capacity_kwh)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (
                'System Administrator',
                'admin@evcharge.org',
                hash_password('Admin@12345'),
                'admin',
                'Tata Nexon EV Max',
                40.5
            ))
            print('Seeded admin user: admin@evcharge.org / Admin@12345')

        driver = conn.execute('SELECT id FROM users WHERE email = ?', ('driver@evcharge.org',)).fetchone()
        if not driver:
            conn.execute('''
                INSERT INTO users (name, email, password_hash, role, vehicle_model, battery_capacity_kwh)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (
                'Rahul Sharma (EV Driver)',
                'driver@evcharge.org',
                hash_password('User@12345'),
                'user',
                'MG ZS EV 2024',
                50.3
            ))
            print('Seeded driver user: driver@evcharge.org / User@12345')

        # Seed stations
        station_count = conn.execute('SELECT COUNT(*) as count FROM charging_stations').fetchone()['count']
        if station_count < len(INITIAL_STATIONS):
            for st in INITIAL_STATIONS:
                existing = conn.execute('SELECT id FROM charging_stations WHERE name = ?', (st['name'],)).fetchone()
                if not existing:
                    cursor = conn.execute('''
                        INSERT INTO charging_stations (
                            name, operator, address, city, state, latitude, longitude,
                            connector_types, power_kw, pricing_per_kwh, total_ports,
                            available_ports, facilities, is_demo, status
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'operational')
                    ''', (
                        st['name'], st['operator'], st['address'], st['city'], st['state'],
                        st['latitude'], st['longitude'], json.dumps(st['connector_types']),
                        st['power_kw'], st['pricing_per_kwh'], st['total_ports'],
                        st['available_ports'], json.dumps(st['facilities'])
                    ))
                    station_id = cursor.lastrowid
                    
                    # Also insert tariff into charging_prices
                    conn.execute('''
                        INSERT OR REPLACE INTO charging_prices (
                            station_id, base_rate_per_kwh, peak_rate_per_kwh, peak_hours_start, peak_hours_end
                        ) VALUES (?, ?, ?, '18:00', '22:00')
                    ''', (station_id, st['pricing_per_kwh'], round(st['pricing_per_kwh'] * 1.35, 1)))

            print(f'Successfully seeded {len(INITIAL_STATIONS)} charging stations!')

        # Seed sample demo bookings if none exist
        booking_count = conn.execute('SELECT COUNT(*) as count FROM bookings').fetchone()['count']
        if booking_count == 0:
            user = conn.execute('SELECT id FROM users WHERE email = ?', ('driver@evcharge.org',)).fetchone()
            user_id = user['id'] if user else 2
            stations = conn.execute('SELECT id, name, pricing_per_kwh FROM charging_stations LIMIT 3').fetchall()
            today = datetime.date.today().isoformat()
            
            for i, st in enumerate(stations):
                ref = f'EVB-{random.randint(100000, 999999)}'
                start_h = 10 + i * 2
                conn.execute('''
                    INSERT INTO bookings (
                        user_id, station_id, connector_type, booking_date,
                        start_time, end_time, duration_min, total_price, status, booking_ref
                    ) VALUES (?, ?, 'CCS2', ?, ?, ?, 60, ?, 'confirmed', ?)
                ''', (
                    user_id, st['id'], today,
                    f'{start_h:02d}:00', f'{start_h+1:02d}:00',
                    round(st['pricing_per_kwh'] * 35.0, 2),
                    ref
                ))
            print('Seeded 3 sample bookings for demonstration.')

if __name__ == '__main__':
    seed_database()
