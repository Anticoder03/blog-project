import axios from 'axios';

export const API_BASE =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('blog_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // Keep cancellations intact so callers can tell them apart from real errors.
    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
      return Promise.reject(error);
    }
    return Promise.reject(
      error.response?.data || { message: error.message || 'Network error' },
    );
  },
);

export const errorMessage = (error) =>
  error?.message || 'Something went wrong. Please try again.';

export const mediaUrl = (path) => {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${new URL(API_BASE).origin}${path}`;
};

export default api;
