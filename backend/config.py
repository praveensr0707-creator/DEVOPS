import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')

class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'default_ev_super_secret_jwt_key_2026')
    DATABASE_PATH = os.getenv('DATABASE_PATH', str(BASE_DIR / 'backend' / 'database.db'))
    if not os.path.isabs(DATABASE_PATH):
        DATABASE_PATH = str(BASE_DIR / DATABASE_PATH)
    
    JWT_EXPIRATION_HOURS = int(os.getenv('JWT_EXPIRATION_HOURS', 24))
    PORT = int(os.getenv('FLASK_PORT', 5000))
    DEBUG = os.getenv('FLASK_ENV', 'development') == 'development'
    
    # Machine Learning model paths
    MODEL_PATH = str(BASE_DIR / 'backend' / 'models' / 'demand_rf_model.joblib')
    MODEL_METADATA_PATH = str(BASE_DIR / 'backend' / 'models' / 'model_metadata.json')
    DATASET_PATH = str(BASE_DIR / 'backend' / 'data' / 'charging_sessions.csv')
    
    # Routing API
    OSRM_BASE_URL = os.getenv('OSRM_BASE_URL', 'https://router.project-osrm.org')
    
    # Demand Classification Thresholds (Utilization %)
    DEMAND_LOW_THRESHOLD = 0.35      # < 35% is Low
    DEMAND_HIGH_THRESHOLD = 0.75     # > 75% is High
