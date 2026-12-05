import axios from 'axios';

export function resolveApiBaseUrl(raw = import.meta.env.VITE_API_URL) {
  const base = (raw || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
}

const API_URL = resolveApiBaseUrl();

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cir_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (!['/login', '/register', '/'].includes(currentPath)) {
        localStorage.removeItem('cir_token');
        localStorage.removeItem('cir_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
