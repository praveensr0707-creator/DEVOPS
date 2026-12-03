import datetime
from flask import Blueprint, request, jsonify
from backend.ml.model_service import DemandPredictionService

prediction_bp = Blueprint('prediction', __name__)

@prediction_bp.route('/metrics', methods=['GET'])
def get_model_metrics():
    service = DemandPredictionService.get_instance()
    metadata = service.get_metadata()
    return jsonify({
        'status': 'success',
        'metrics': metadata.get('metrics', {}),
        'algorithm': metadata.get('algorithm', 'Random Forest Regression (Scikit-Learn)'),
        'feature_importances': metadata.get('feature_importances', {}),
        'thresholds': metadata.get('demand_thresholds', {}),
        'total_samples': metadata.get('total_samples', 0),
        'train_samples': metadata.get('train_samples', 0),
        'test_samples': metadata.get('test_samples', 0),
        'disclaimer': metadata.get('dataset_disclaimer', 'Demonstration dataset based on diurnal traffic heuristics.')
    }), 200

@prediction_bp.route('/station/<int:station_id>', methods=['GET'])
def predict_station_demand(station_id):
    date_str = request.args.get('date', datetime.date.today().isoformat())
    hour_param = request.args.get('hour')

    service = DemandPredictionService.get_instance()

    if hour_param is not None:
        try:
            hour = int(hour_param)
            if not 0 <= hour <= 23:
                return jsonify({'error': 'Hour must be between 0 and 23'}), 400
        except ValueError:
            return jsonify({'error': 'Invalid hour format'}), 400

        result = service.predict_hour(station_id, date_str, hour)
        return jsonify(result), 200
    else:
        # Full 24-hour diurnal curve
        result = service.predict_24h_curve(station_id, date_str)
        return jsonify(result), 200

@prediction_bp.route('/simulate', methods=['POST'])
def simulate_custom_demand():
    data = request.get_json() or {}
    capacity = int(data.get('capacity', 6))
    hour = int(data.get('hour', 14))
    day_of_week = int(data.get('day_of_week', 2)) # 0=Mon, 6=Sun
    month = int(data.get('month', 10))
    is_holiday = int(data.get('is_holiday', 0))
    temp = float(data.get('ambient_temp_c', 28.0))
    poi = float(data.get('poi_score', 2.5))

    service = DemandPredictionService.get_instance()
    import pandas as pd
    input_df = pd.DataFrame([{
        'station_capacity': capacity,
        'hour': hour,
        'day_of_week': day_of_week,
        'month': month,
        'is_weekend': 1 if day_of_week in [5, 6] else 0,
        'is_holiday': is_holiday,
        'poi_score': poi,
        'ambient_temp_c': temp
    }])

    pred = float(service._model.predict(input_df)[0])
    pred = round(max(0.0, min(float(capacity), pred)), 2)
    utilization = round(pred / capacity, 4)
    level, label, color = service.classify_demand(utilization)

    return jsonify({
        'predicted_concurrent_sessions': pred,
        'capacity': capacity,
        'utilization_rate': utilization,
        'utilization_pct': round(utilization * 100, 1),
        'demand_level': level,
        'demand_label': label,
        'status_color': color
    }), 200
