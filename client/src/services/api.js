import axios from 'axios';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
api.interceptors.request.use(config => {
  const token = localStorage.getItem('getfly_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && !['/auth/login', '/auth/register'].some(path => error.config?.url?.includes(path))) {
    localStorage.removeItem('getfly_token'); localStorage.removeItem('getfly_user');
    if (window.location.pathname !== '/login') window.location.href = '/login';
  }
  return Promise.reject(error);
});
export const messageFromError = error => error.response?.data?.message || 'Something went wrong. Please try again.';
export default api;
