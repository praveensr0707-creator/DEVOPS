import os
import sys
from pathlib import Path
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS

# Add root directory to sys.path
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from backend.config import Config
from backend.database import init_db
from backend.routes.auth_routes import auth_bp
from backend.routes.station_routes import station_bp
from backend.routes.prediction_routes import prediction_bp
from backend.routes.emergency_routes import emergency_bp
from backend.routes.booking_routes import booking_bp
from backend.routes.cost_routes import cost_bp
from backend.routes.admin_routes import admin_bp
from backend.ml.model_service import DemandPredictionService

def create_app(config_class=Config):
    app = Flask(__name__, static_folder='../frontend/dist', static_url_path='')
    app.config.from_object(config_class)

    # Enable CORS for frontend clients
    CORS(app, resources={r'/api/*': {'origins': '*'}}, supports_credentials=True)

    # Register API blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(station_bp, url_prefix='/api/stations')
    app.register_blueprint(prediction_bp, url_prefix='/api/prediction')
    app.register_blueprint(emergency_bp, url_prefix='/api/emergency')
    app.register_blueprint(booking_bp, url_prefix='/api/bookings')
    app.register_blueprint(cost_bp, url_prefix='/api/cost')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')

    @app.route('/', methods=['GET'])
    def root():
        if app.static_folder and os.path.exists(os.path.join(app.static_folder, 'index.html')):
            return send_from_directory(app.static_folder, 'index.html')
        return jsonify({
            'message': 'AI-Based Smart EV Charging Station API is running',
            'health': '/api/health',
            'stations': '/api/stations'
        }), 200

    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            'status': 'healthy',
            'service': 'AI-Based Smart EV Charging Station System API',
            'version': '1.0.0',
            'model_loaded': DemandPredictionService.get_instance()._model is not None,
            'demo_mode': True
        }), 200

    @app.errorhandler(404)
    def not_found(e):
        if app.static_folder and os.path.exists(os.path.join(app.static_folder, 'index.html')):
            return send_from_directory(app.static_folder, 'index.html')
        return jsonify({'error': 'Resource not found'}), 404

    @app.errorhandler(500)
    def internal_error(e):
        return jsonify({'error': 'Internal server error'}), 500

    return app

app = create_app()

if __name__ == '__main__':
    init_db()
    DemandPredictionService.get_instance().load()
    print(f'Starting EV Charging Backend on port {Config.PORT}...')
    app.run(host='0.0.0.0', port=Config.PORT, debug=Config.DEBUG)
