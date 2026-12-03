import os
import tempfile
import pytest
import sys
from pathlib import Path

# Ensure root directory is on sys.path
BASE_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(BASE_DIR))

from backend.app import create_app
from backend.database import init_db
from backend.seed_data import seed_database
from backend.config import Config

@pytest.fixture
def app():
    # Setup temp DB
    db_fd, db_path = tempfile.mkstemp()
    
    class TestConfig(Config):
        TESTING = True
        DATABASE_PATH = db_path
        SECRET_KEY = 'test_secret_key_123'

    init_db(db_path)
    # Temporarily override database path in Config
    orig_path = Config.DATABASE_PATH
    Config.DATABASE_PATH = db_path
    
    seed_database()

    app = create_app(TestConfig)
    
    yield app

    # Teardown
    Config.DATABASE_PATH = orig_path
    try:
        os.close(db_fd)
        os.unlink(db_path)
    except Exception:
        pass

@pytest.fixture
def client(app):
    return app.test_client()

@pytest.fixture
def auth_tokens(client):
    # Log in test user
    u_resp = client.post('/api/auth/login', json={
        'email': 'driver@evcharge.org',
        'password': 'User@12345'
    })
    user_token = u_resp.get_json()['token']

    # Log in admin
    a_resp = client.post('/api/auth/login', json={
        'email': 'admin@evcharge.org',
        'password': 'Admin@12345'
    })
    admin_token = a_resp.get_json()['token']

    return {
        'user_token': user_token,
        'admin_token': admin_token
    }
