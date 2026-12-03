import os
import json
import numpy as np
import pandas as pd
from pathlib import Path
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))
from backend.config import Config

FEATURE_COLUMNS = [
    'station_capacity',
    'hour',
    'day_of_week',
    'month',
    'is_weekend',
    'is_holiday',
    'poi_score',
    'ambient_temp_c'
]

def train_and_evaluate(dataset_path=None, model_path=None, metadata_path=None):
    if dataset_path is None:
        dataset_path = Config.DATASET_PATH
    if model_path is None:
        model_path = Config.MODEL_PATH
    if metadata_path is None:
        metadata_path = Config.MODEL_METADATA_PATH

    print(f'Loading dataset from {dataset_path}...')
    df = pd.read_csv(dataset_path)

    X = df[FEATURE_COLUMNS]
    y = df['concurrent_sessions']

    print('Splitting dataset (80% train, 20% test)...')
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    print('Training RandomForestRegressor model...')
    rf_model = RandomForestRegressor(
        n_estimators=100,
        max_depth=14,
        min_samples_split=4,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1
    )
    rf_model.fit(X_train, y_train)

    print('Evaluating model on test partition...')
    y_pred = rf_model.predict(X_test)
    
    mae = float(mean_absolute_error(y_test, y_pred))
    mse = float(mean_squared_error(y_test, y_pred))
    rmse = float(np.sqrt(mse))
    r2 = float(r2_score(y_test, y_pred))

    print(f'Model Evaluation Results:')
    print(f'  MAE:  {mae:.4f} sessions')
    print(f'  RMSE: {rmse:.4f} sessions')
    print(f'  R^2:  {r2:.4f}')

    # Feature importance
    feature_importances = dict(zip(FEATURE_COLUMNS, [float(v) for v in rf_model.feature_importances_]))
    print('Feature Importances:', json.dumps(feature_importances, indent=2))

    # Save model and metadata
    os.makedirs(os.path.dirname(model_path), exist_ok=True)
    joblib.dump(rf_model, model_path)
    print(f'Saved serialized model to {model_path}')

    metadata = {
        'model_name': 'RandomForestRegressor_EV_Demand',
        'algorithm': 'Random Forest Regression (Scikit-Learn)',
        'target_variable': 'concurrent_sessions',
        'total_samples': int(len(df)),
        'train_samples': int(len(X_train)),
        'test_samples': int(len(X_test)),
        'feature_columns': FEATURE_COLUMNS,
        'metrics': {
            'mae': round(mae, 4),
            'rmse': round(rmse, 4),
            'r2_score': round(r2, 4)
        },
        'feature_importances': feature_importances,
        'demand_thresholds': {
            'low': {
                'max_utilization': Config.DEMAND_LOW_THRESHOLD,
                'label': 'Low Demand',
                'description': 'Under 35% capacity in use. Immediate charging available without waiting.'
            },
            'medium': {
                'min_utilization': Config.DEMAND_LOW_THRESHOLD,
                'max_utilization': Config.DEMAND_HIGH_THRESHOLD,
                'label': 'Medium Demand',
                'description': '35% to 75% capacity in use. Normal operational turnover.'
            },
            'high': {
                'min_utilization': Config.DEMAND_HIGH_THRESHOLD,
                'label': 'High Demand',
                'description': 'Over 75% capacity in use. Peak congestion, advance booking strongly advised.'
            }
        },
        'dataset_disclaimer': 'Trained on 64,800 historical EV charging records generated to reflect realistic urban diurnal traffic patterns and calendar seasonality for research evaluation.'
    }

    with open(metadata_path, 'w', encoding='utf-8') as f:
        json.dump(metadata, f, indent=2)
    print(f'Saved metadata to {metadata_path}')

    return metadata

if __name__ == '__main__':
    train_and_evaluate()
