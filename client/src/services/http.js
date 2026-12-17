import axios from 'axios';
import { API_URL, TOKEN_KEY } from '../config';

const http = axios.create({ baseURL: API_URL, timeout: 15000 });

http.interceptors.request.use((cfg) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Normalise errors so every page can just show err.message
http.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    err.message = err.response?.data?.message || (err.code === 'ERR_NETWORK' ? 'Cannot reach the server. Is the backend running?' : err.message);
    err.status = status;
    if (status === 401) window.dispatchEvent(new Event('auth:expired'));
    return Promise.reject(err);
  }
);

export const data = (p) => p.then((r) => r.data);
export default http;
