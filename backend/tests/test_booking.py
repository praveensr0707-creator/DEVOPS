import datetime

def test_booking_flow_and_conflict_prevention(client, auth_tokens):
    headers = {'Authorization': f"Bearer {auth_tokens['user_token']}"}
    tomorrow = (datetime.date.today() + datetime.timedelta(days=1)).isoformat()

    # 1. Book first slot at station 1
    res1 = client.post('/api/bookings', json={
        'station_id': 1,
        'connector_type': 'CCS2',
        'booking_date': tomorrow,
        'start_time': '14:00',
        'duration_min': 60
    }, headers=headers)
    assert res1.status_code == 201
    booking1 = res1.get_json()['booking']
    assert booking1['status'] == 'confirmed'
    assert booking1['start_time'] == '14:00'
    assert booking1['end_time'] == '15:00'

    # Book second slot up to port limit (station 1 total_ports=6, 3 connectors -> port_limit = 2)
    res2 = client.post('/api/bookings', json={
        'station_id': 1,
        'connector_type': 'CCS2',
        'booking_date': tomorrow,
        'start_time': '14:30', # Overlaps with 14:00 - 15:00
        'duration_min': 60
    }, headers=headers)
    assert res2.status_code == 201

    # Attempt third overlapping booking that exceeds capacity
    res3 = client.post('/api/bookings', json={
        'station_id': 1,
        'connector_type': 'CCS2',
        'booking_date': tomorrow,
        'start_time': '14:15', # Overlaps!
        'duration_min': 60
    }, headers=headers)
    assert res3.status_code == 409
    data3 = res3.get_json()
    assert 'fully booked' in data3['error']
    assert 'suggested_alternative_times' in data3

    # 4. View bookings
    res_list = client.get('/api/bookings/my', headers=headers)
    assert res_list.status_code == 200
    my_bookings = res_list.get_json()['bookings']
    assert len(my_bookings) >= 2

    # 5. Cancel first booking
    cancel_res = client.post(f"/api/bookings/{booking1['id']}/cancel", headers=headers)
    assert cancel_res.status_code == 200
    assert cancel_res.get_json()['status'] == 'cancelled'

    # 6. Now slot should be free again!
    res_retry = client.post('/api/bookings', json={
        'station_id': 1,
        'connector_type': 'CCS2',
        'booking_date': tomorrow,
        'start_time': '14:15',
        'duration_min': 60
    }, headers=headers)
    assert res_retry.status_code == 201
