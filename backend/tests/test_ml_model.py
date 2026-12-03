def test_ml_metrics_endpoint(client):
    res = client.get('/api/prediction/metrics')
    assert res.status_code == 200
    data = res.get_json()
    assert data['status'] == 'success'
    assert 'mae' in data['metrics']
    assert 'rmse' in data['metrics']
    assert 'r2_score' in data['metrics']
    assert data['metrics']['r2_score'] > 0.80 # Strong predictive fit

def test_station_hourly_prediction(client):
    res = client.get('/api/prediction/station/1?date=2026-10-22&hour=18')
    assert res.status_code == 200
    data = res.get_json()
    assert data['station_id'] == 1
    assert data['hour'] == 18
    assert data['demand_level'] in ['Low', 'Medium', 'High']
    assert 0 <= data['utilization_rate'] <= 1.0
    assert 'recommendation' in data

def test_station_24h_curve(client):
    res = client.get('/api/prediction/station/1?date=2026-10-22')
    assert res.status_code == 200
    data = res.get_json()
    assert len(data['hourly_curve']) == 24
    assert 'summary' in data
    assert 'peak_hour' in data['summary']

def test_cost_estimator(client):
    res = client.post('/api/cost/estimate', json={
        'battery_capacity_kwh': 40.5,
        'current_pct': 20.0,
        'target_pct': 80.0,
        'tariff_per_kwh': 18.0,
        'charger_power_kw': 50.0,
        'efficiency_pct': 90.0
    })
    assert res.status_code == 200
    data = res.get_json()['results']
    assert data['net_energy_needed_kwh'] == 24.3 # (80 - 20)/100 * 40.5
    assert data['grid_energy_drawn_kwh'] == 27.0 # 24.3 / 0.9
    assert data['total_cost'] == 486.0 # 27.0 * 18.0
    assert data['fuel_comparison']['estimated_savings'] > 0
