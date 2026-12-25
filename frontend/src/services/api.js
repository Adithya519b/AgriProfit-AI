import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('agriprofit_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const hadToken = Boolean(localStorage.getItem('agriprofit_token'));
      localStorage.removeItem('agriprofit_token');
      localStorage.removeItem('agriprofit_user');
      if (hadToken && window.location.pathname.startsWith('/dashboard')) {
        window.location.href = '/login?reason=session';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
