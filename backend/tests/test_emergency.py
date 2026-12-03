def test_emergency_assist_sufficient_battery(client):
    # Location near Electronic City, Bengaluru (lat 12.84, lng 77.66)
    res = client.post('/api/emergency/assist', json={
        'lat': 12.8450,
        'lng': 77.6600,
        'battery_pct': 30.0,
        'vehicle_range_km': 100.0,
        'safety_margin_pct': 15.0
    })
    assert res.status_code == 200
    data = res.get_json()
    assert data['status'] == 'safe'
    assert data['reachable_count'] > 0
    assert data['recommended_station'] is not None
    assert 'emergency_contacts' in data
    assert 'energy_saving_tips' in data
    assert data['user_state']['effective_range_km'] == 85.0 # 100 * (1 - 0.15)

def test_emergency_assist_critical_out_of_range(client):
    # Location in remote ocean / isolated location where no stations are reachable
    res = client.post('/api/emergency/assist', json={
        'lat': 0.0,
        'lng': 0.0,
        'battery_pct': 3.0,
        'vehicle_range_km': 8.0,
        'safety_margin_pct': 15.0
    })
    assert res.status_code == 200
    data = res.get_json()
    assert data['status'] == 'critical'
    assert data['reachable_count'] == 0
    assert 'CRITICAL WARNING' in data['alert_message']
    assert len(data['emergency_contacts']) >= 2
