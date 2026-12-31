import axios from 'axios';
import { useSyncExternalStore } from 'react';

// The admin login is separate from the shopper's. It ends when the browser tab closes, or after 8 hours.
const KEY = 'vibemart.admin';
const listeners = new Set();

export const getAdminToken = () => sessionStorage.getItem(KEY);

export function setAdminToken(token) {
  if (token) sessionStorage.setItem(KEY, token);
  else sessionStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useAdminToken = () => useSyncExternalStore(subscribe, getAdminToken);

// Every admin request goes through here
export const adminApi = axios.create({ baseURL: 'http://localhost:8080/api' });

adminApi.interceptors.request.use((config) => {
  const token = getAdminToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// The server no longer accepts the login: show the login page again
adminApi.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && getAdminToken()) setAdminToken(null);
  return Promise.reject(error);
});
