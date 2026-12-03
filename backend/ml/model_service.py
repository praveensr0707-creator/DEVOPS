import os
import json
import datetime
import numpy as np
import pandas as pd
import joblib
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))
from backend.config import Config
from backend.database import get_db

class DemandPredictionService:
    _instance = None
    _model = None
    _metadata = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
            cls._instance.load()
        return cls._instance

    def load(self):
        if os.path.exists(Config.MODEL_PATH) and os.path.exists(Config.MODEL_METADATA_PATH):
            self._model = joblib.load(Config.MODEL_PATH)
            with open(Config.MODEL_METADATA_PATH, 'r', encoding='utf-8') as f:
                self._metadata = json.load(f)
            print('Successfully loaded Random Forest Demand Model and Metadata.')
        else:
            print('Warning: Model files not found. Call train_and_evaluate first.')

    def classify_demand(self, utilization: float) -> tuple[str, str, str]:
        # returns (level, label, color_code)
        if utilization < Config.DEMAND_LOW_THRESHOLD:
            return 'Low', 'Low Demand', '#10b981' # Green
        elif utilization <= Config.DEMAND_HIGH_THRESHOLD:
            return 'Medium', 'Medium Demand', '#f59e0b' # Amber
        else:
            return 'High', 'High Demand (Peak)', '#ef4444' # Red

    def get_station_info(self, station_id: int):
        with get_db() as conn:
            station = conn.execute(
                'SELECT id, name, total_ports, power_kw, pricing_per_kwh, city FROM charging_stations WHERE id = ?',
                (station_id,)
            ).fetchone()
            if station:
                return dict(station)
        return {
            'id': station_id,
            'name': f'Station #{station_id}',
            'total_ports': 6,
            'power_kw': 60.0,
            'pricing_per_kwh': 18.0,
            'city': 'Metro'
        }

    def predict_hour(self, station_id: int, date_str: str, hour: int) -> dict:
        if self._model is None:
            self.load()
        
        station = self.get_station_info(station_id)
        capacity = station.get('total_ports', 6)

        try:
            target_date = datetime.date.fromisoformat(date_str)
        except Exception:
            target_date = datetime.date.today()

        day_of_week = target_date.weekday()
        month = target_date.month
        is_weekend = 1 if day_of_week in [5, 6] else 0
        
        # Holidays table
        holidays = {(4, 14), (5, 1), (8, 15), (10, 2), (10, 24), (11, 12), (12, 25), (1, 26)}
        is_holiday = 1 if (month, target_date.day) in holidays else 0
        
        # Surrounding POI score heuristics
        poi_score = 2.6
        temp = 26.0 + 7.0 * np.sin((hour - 9) * np.pi / 12)

        input_df = pd.DataFrame([{
            'station_capacity': capacity,
            'hour': hour,
            'day_of_week': day_of_week,
            'month': month,
            'is_weekend': is_weekend,
            'is_holiday': is_holiday,
            'poi_score': poi_score,
            'ambient_temp_c': round(temp, 1)
        }])

        raw_pred = float(self._model.predict(input_df)[0])
        pred_sessions = round(max(0.0, min(float(capacity), raw_pred)), 2)
        utilization = round(pred_sessions / capacity, 4)
        level, label, color = self.classify_demand(utilization)

        # Estimated queue/wait time in minutes based on utilization
        if level == 'Low':
            estimated_wait_min = 0
            recommendation = 'Excellent time to charge. Multiple open ports available.'
        elif level == 'Medium':
            estimated_wait_min = 5
            recommendation = 'Normal turnover. Charging slots readily accessible.'
        else:
            estimated_wait_min = 25
            recommendation = 'High congestion alert. Advance slot booking or choosing an alternative station is strongly recommended.'

        return {
            'station_id': station_id,
            'station_name': station['name'],
            'capacity': capacity,
            'date': target_date.isoformat(),
            'hour': hour,
            'time_label': f'{hour:02d}:00',
            'predicted_concurrent_sessions': pred_sessions,
            'available_estimated_ports': max(0, capacity - int(round(pred_sessions))),
            'utilization_rate': utilization,
            'utilization_pct': round(utilization * 100, 1),
            'demand_level': level,
            'demand_label': label,
            'status_color': color,
            'estimated_wait_min': estimated_wait_min,
            'recommendation': recommendation
        }

    def predict_24h_curve(self, station_id: int, date_str: str) -> dict:
        hourly_predictions = []
        for h in range(24):
            hourly_predictions.append(self.predict_hour(station_id, date_str, h))
        
        avg_utilization = np.mean([h['utilization_rate'] for h in hourly_predictions])
        peak_hour = max(hourly_predictions, key=lambda x: x['predicted_concurrent_sessions'])
        lowest_hour = min(hourly_predictions, key=lambda x: x['predicted_concurrent_sessions'])

        return {
            'station_id': station_id,
            'date': date_str,
            'hourly_curve': hourly_predictions,
            'summary': {
                'avg_utilization_pct': round(float(avg_utilization) * 100, 1),
                'peak_hour': peak_hour['time_label'],
                'peak_sessions': peak_hour['predicted_concurrent_sessions'],
                'peak_level': peak_hour['demand_level'],
                'optimal_hour': lowest_hour['time_label'],
                'optimal_sessions': lowest_hour['predicted_concurrent_sessions']
            }
        }

    def get_metadata(self) -> dict:
        if self._metadata is None:
            self.load()
        return self._metadata or {}
