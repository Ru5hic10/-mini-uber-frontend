import axios from 'axios';
import { API_BASE_URL } from '../config';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  withCredentials: false,
  headers: {
    'Content-Type': 'application/json',
  },
});

let bearerToken: string | null = null;

export const setAuthToken = (token: string | null) => {
  bearerToken = token;
};

api.interceptors.request.use((config) => {
  if (bearerToken && config.headers) {
    config.headers.Authorization = `Bearer ${bearerToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error?.response?.data?.message || error.message || 'Request failed';
    return Promise.reject(new Error(message));
  }
);

export default api;
