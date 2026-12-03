const API_BASE = '/api';

export const getAuthToken = () => localStorage.getItem('ev_auth_token');
export const setAuthToken = (token) => localStorage.setItem('ev_auth_token', token);
export const removeAuthToken = () => localStorage.removeItem('ev_auth_token');

export async function apiRequest(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.error || `Request failed with status ${response.status}`;
    const err = new Error(errorMsg);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  login: (email, password) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  getProfile: () => apiRequest('/auth/profile'),
  updateProfile: (payload) => apiRequest('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  // Stations
  getStations: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/stations${query ? `?${query}` : ''}`);
  },
  getStation: (id) => apiRequest(`/stations/${id}`),
  getAlternatives: (id) => apiRequest(`/stations/${id}/alternatives`),
  getRoute: (startLat, startLng, endLat, endLng) => {
    return apiRequest(`/stations/route?start_lat=${startLat}&start_lng=${startLng}&end_lat=${endLat}&end_lng=${endLng}`);
  },

  // Prediction
  getPredictionMetrics: () => apiRequest('/prediction/metrics'),
  getStationPrediction: (id, date, hour) => {
    let q = `?date=${encodeURIComponent(date)}`;
    if (hour !== undefined && hour !== null) q += `&hour=${hour}`;
    return apiRequest(`/prediction/station/${id}${q}`);
  },
  simulateDemand: (payload) => apiRequest('/prediction/simulate', { method: 'POST', body: JSON.stringify(payload) }),

  // Emergency
  emergencyAssist: (payload) => apiRequest('/emergency/assist', { method: 'POST', body: JSON.stringify(payload) }),

  // Bookings
  createBooking: (payload) => apiRequest('/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  getMyBookings: () => apiRequest('/bookings/my'),
  cancelBooking: (id) => apiRequest(`/bookings/${id}/cancel`, { method: 'POST' }),

  // Cost
  getCostPresets: () => apiRequest('/cost/presets'),
  estimateCost: (payload) => apiRequest('/cost/estimate', { method: 'POST', body: JSON.stringify(payload) }),

  // Admin
  getAdminStats: () => apiRequest('/admin/stats'),
  createStation: (payload) => apiRequest('/admin/stations', { method: 'POST', body: JSON.stringify(payload) }),
  updateStation: (id, payload) => apiRequest(`/admin/stations/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteStation: (id) => apiRequest(`/admin/stations/${id}`, { method: 'DELETE' }),
  getAllBookings: (status) => apiRequest(`/admin/bookings${status ? `?status=${status}` : ''}`),
  updateTariff: (id, payload) => apiRequest(`/admin/prices/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  retrainModel: () => apiRequest('/admin/retrain-model', { method: 'POST' }),
  resetDemoData: () => apiRequest('/admin/reset-demo-data', { method: 'POST' })
};