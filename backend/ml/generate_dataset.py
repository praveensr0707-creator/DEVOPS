import os
import random
import datetime
import numpy as np
import pandas as pd
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))
from backend.config import Config

def generate_historical_demand_dataset(num_days=180, output_path=None):
    if output_path is None:
        output_path = Config.DATASET_PATH
    
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    stations = [
        {'id': 1, 'name': 'Electronic City', 'capacity': 6, 'poi_score': 2.5},
        {'id': 2, 'name': 'Koramangala', 'capacity': 4, 'poi_score': 2.8},
        {'id': 3, 'name': 'Whitefield ITPL', 'capacity': 8, 'poi_score': 2.7},
        {'id': 4, 'name': 'Indiranagar', 'capacity': 4, 'poi_score': 2.9},
        {'id': 5, 'name': 'MG Road Metro', 'capacity': 6, 'poi_score': 3.0},
        {'id': 6, 'name': 'Hebbal Flyover', 'capacity': 8, 'poi_score': 2.2},
        {'id': 7, 'name': 'Connaught Place', 'capacity': 6, 'poi_score': 3.0},
        {'id': 8, 'name': 'DLF Cyber City', 'capacity': 8, 'poi_score': 2.9},
        {'id': 9, 'name': 'Sector 18 Noida', 'capacity': 4, 'poi_score': 2.4},
        {'id': 10, 'name': 'Aerocity District', 'capacity': 10, 'poi_score': 2.8},
        {'id': 11, 'name': 'BKC Mumbai', 'capacity': 8, 'poi_score': 3.0},
        {'id': 12, 'name': 'Hinjawadi Pune', 'capacity': 6, 'poi_score': 2.6},
        {'id': 13, 'name': 'HITEC City Hyderabad', 'capacity': 8, 'poi_score': 2.9},
        {'id': 14, 'name': 'OMR Chennai', 'capacity': 6, 'poi_score': 2.5},
        {'id': 15, 'name': 'Expressway Urse', 'capacity': 8, 'poi_score': 2.1}
    ]

    start_date = datetime.date(2026, 4, 1)
    rows = []
    
    holidays = {
        (4, 14), (5, 1), (8, 15), (10, 2), (10, 24), (11, 12), (12, 25), (1, 26)
    }

    random.seed(42)
    np.random.seed(42)

    for day_offset in range(num_days):
        current_date = start_date + datetime.timedelta(days=day_offset)
        month = current_date.month
        day_of_week = current_date.weekday()
        is_weekend = 1 if day_of_week in [5, 6] else 0
        is_holiday = 1 if (month, current_date.day) in holidays else 0
        
        for st in stations:
            station_id = st['id']
            capacity = st['capacity']
            poi = st['poi_score']
            
            for hour in range(24):
                # Diurnal traffic factor: EV charging has morning peak (8-10 AM) and evening peak (5-9 PM)
                if 8 <= hour <= 10:
                    base_factor = 0.70 if is_weekend == 0 else 0.45
                elif 11 <= hour <= 16:
                    base_factor = 0.50 if is_weekend == 0 else 0.65
                elif 17 <= hour <= 21:
                    base_factor = 0.85 if is_weekend == 0 else 0.75
                elif 22 <= hour <= 23:
                    base_factor = 0.40
                elif 0 <= hour <= 5:
                    base_factor = 0.12 # Overnight depot/slow charging
                else: # 6-7 AM
                    base_factor = 0.30

                # Ambient temperature simulation (higher AC usage in hot afternoon increases charging needs)
                temp = 25.0 + 8.0 * np.sin((hour - 9) * np.pi / 12) + random.uniform(-2, 2)
                
                # Demand calculation with natural variance
                noise = np.random.normal(0, 0.08)
                utilization = base_factor * (poi / 2.5) + (0.05 if is_holiday else 0.0) + noise
                utilization = max(0.05, min(0.98, utilization))
                
                concurrent_sessions = int(round(utilization * capacity))
                concurrent_sessions = min(capacity, max(0, concurrent_sessions))
                
                # Realistic energy dispensed in kWh for that hour
                avg_power_per_session = 35.0 # kW
                hourly_energy_kwh = round(concurrent_sessions * avg_power_per_session * random.uniform(0.7, 0.95), 2)
                
                rows.append({
                    'station_id': station_id,
                    'station_capacity': capacity,
                    'date': current_date.isoformat(),
                    'hour': hour,
                    'day_of_week': day_of_week,
                    'month': month,
                    'is_weekend': is_weekend,
                    'is_holiday': is_holiday,
                    'poi_score': poi,
                    'ambient_temp_c': round(temp, 1),
                    'concurrent_sessions': concurrent_sessions,
                    'utilization_rate': round(concurrent_sessions / capacity, 4),
                    'hourly_energy_kwh': hourly_energy_kwh
                })

    df = pd.DataFrame(rows)
    df.to_csv(output_path, index=False)
    print(f'Generated {len(df)} historical charging demand records saved to {output_path}')
    return df

if __name__ == '__main__':
    generate_historical_demand_dataset()
