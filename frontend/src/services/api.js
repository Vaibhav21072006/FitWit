import axios from 'axios';

const rawApiUrl = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
const API_BASE_URL = `${rawApiUrl.replace(/\/+$/, '')}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('fitwit_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (e) {
    console.warn('Could not read token', e);
  }
  return config;
});

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  googleLogin: (credential) => api.post('/auth/google/', { credential }),
  getProfile: () => api.get('/users/me'),
  updateProfile: (data) => api.patch('/users/me', data),
};

export const catalogAPI = {
  list: (params) => api.get('/catalog/', { params }),
  get: (id) => api.get(`/catalog/${id}`),
};

export const scanAPI = {
  measure: (data) => api.post('/scan/measure', data),
  skinTone: (data) => api.post('/scan/skin-tone', data),
};

export const bodyProfileAPI = {
  getProfile: () => api.get('/body-profile'),
  updateProfile: (data) => api.post('/body-profile', data),
  deleteScanData: () => api.delete('/body-profile/scan-data'),
};

export const tryonAPI = {
  generate: (data) => api.post('/tryon/generate/', data),
  liveSession: (data) => api.post('/tryon/live-session', data),
  saveLook: (data) => api.post('/tryon/looks/save', data),
  getLooks: () => api.get('/tryon/looks'),
};

export const sizeRecommendationAPI = {
  getRecommendation: (productId, fitPreference = 'regular') =>
    api.post('/size-recommendation', { product_id: productId, fit_preference: fitPreference }),
};

export const garmentAPI = {
  analyze: (data) => api.post('/garments/analyze', data),
  getProfile: (id) => api.get(`/garments/${id}/profile`),
};

export const recommendationsAPI = {
  getPersonalized: () => api.get('/recommendations'),
  getOutfit: (productId) => api.get(`/recommendations/outfit/${productId}`),
};

export const walletAPI = {
  getBalance: () => api.get('/wallet/'),
  addCredits: (amount) => api.post('/wallet/add/', { amount }),
  getHistory: (limit = 10) => api.get(`/wallet/history/?limit=${limit}`),
};

export const commerceAPI = {
  purchase: (itemId, sizeSelected) => api.post('/purchase/', { item_id: itemId, size_selected: sizeSelected }),
  getPurchases: () => api.get('/purchase/'),
  saveWardrobe: (itemId) => api.post('/wardrobe/save/', { item_id: itemId }),
  getWardrobe: () => api.get('/wardrobe/'),
};

export const stylistAPI = {
  recommend: (data) => api.post('/stylist/recommend/', data),
  getScore: (itemId) => api.get(`/stylist/score/${itemId}/`),
  getWeather: (city = 'Mumbai') => api.get(`/stylist/weather/?city=${city}`),
};

export const mlPipelineAPI = {
  /**
   * Run MediaPipe Pose on a captured camera frame (server-side).
   * @param {{ frame_b64: string, user_height_cm?: number }} data
   */
  estimateBodyMeasurements: (data) => api.post('/ml/body-measurements', data),
};

export default api;
