def test_register_success(client):
    res = client.post('/api/auth/register', json={
        'name': 'Test Engineer',
        'email': 'engineer@college.edu',
        'password': 'SecurePassword123!',
        'vehicle_model': 'Tata Nexon EV',
        'battery_capacity_kwh': 40.5
    })
    assert res.status_code == 201
    data = res.get_json()
    assert 'token' in data
    assert data['user']['email'] == 'engineer@college.edu'
    assert data['user']['role'] == 'user'

def test_register_duplicate_email(client):
    res = client.post('/api/auth/register', json={
        'name': 'Driver Two',
        'email': 'driver@evcharge.org', # already seeded
        'password': 'Password123'
    })
    assert res.status_code == 409
    assert 'already exists' in res.get_json()['error']

def test_login_success(client):
    res = client.post('/api/auth/login', json={
        'email': 'driver@evcharge.org',
        'password': 'User@12345'
    })
    assert res.status_code == 200
    data = res.get_json()
    assert 'token' in data
    assert data['user']['role'] == 'user'

def test_login_invalid_password(client):
    res = client.post('/api/auth/login', json={
        'email': 'driver@evcharge.org',
        'password': 'WrongPassword123'
    })
    assert res.status_code == 401

def test_protected_profile_unauthorized(client):
    res = client.get('/api/auth/profile')
    assert res.status_code == 401

def test_protected_profile_authorized(client, auth_tokens):
    res = client.get('/api/auth/profile', headers={
        'Authorization': f"Bearer {auth_tokens['user_token']}"
    })
    assert res.status_code == 200
    assert res.get_json()['user']['email'] == 'driver@evcharge.org'
