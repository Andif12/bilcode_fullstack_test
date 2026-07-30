import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { Capacitor } from '@capacitor/core';

const DEFAULT_BASE_URL = Capacitor.isNativePlatform()
  ? 'http://10.0.2.2:8000/api'
  : 'http://localhost:8000/api';

const getBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('backend_api_url');
    if (stored) return stored;

    const hostname = window.location.hostname;
    if (hostname && hostname !== 'localhost' && hostname !== '127.0.0.1') {
      return `http://${hostname}:8000/api`;
    }
  }
  return DEFAULT_BASE_URL;
};

// Create Axios instance
export const apiClient = axios.create({
  baseURL: getBaseUrl(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request Interceptor: Attach bearer token dynamically
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle errors, session expiration, and offline resilience
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // 1. Handle network/offline errors
    if (!error.response) {
      const offlineError = new Error('You appear to be offline. Please check your network connection.') as any;
      offlineError.status = 0;
      offlineError.isOffline = true;
      return Promise.reject(offlineError);
    }

    const { status, data } = error.response;
    const responseData = data as any;

    // 2. Handle unauthorized (401) errors
    if (status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('auth-unauthorized'));
      }
      const authError = new Error('Session expired. Please log in again.') as any;
      authError.status = 401;
      return Promise.reject(authError);
    }

    // 3. Handle validation (422) errors
    if (status === 422 && responseData?.errors) {
      const validationMessages = Object.values(responseData.errors).flat().join(' ');
      const validationError = new Error(validationMessages || 'Validation failed.') as any;
      validationError.status = 422;
      validationError.data = responseData;
      return Promise.reject(validationError);
    }

    // 4. Handle other HTTP status codes (403, 404, 500)
    let message = 'An unexpected error occurred.';
    if (status === 403) {
      message = responseData?.message || 'Access denied. You do not have permission.';
    } else if (status === 404) {
      message = responseData?.message || 'Requested resource not found.';
    } else if (status === 500) {
      message = 'Internal server error. Please try again later.';
    } else if (responseData?.message) {
      message = responseData.message;
    }

    const apiError = new Error(message) as any;
    apiError.status = status;
    apiError.data = responseData;
    return Promise.reject(apiError);
  }
);

// Wrapper methods
export const apiService = {
  setToken(token: string | null) {
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
  },

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  },

  async get<T>(url: string, params?: any): Promise<T> {
    const response = await apiClient.get<T>(url, { params });
    return response.data;
  },

  async post<T>(url: string, data?: any): Promise<T> {
    const response = await apiClient.post<T>(url, data);
    return response.data;
  },

  async patch<T>(url: string, data?: any): Promise<T> {
    const response = await apiClient.patch<T>(url, data);
    return response.data;
  },

  async delete<T>(url: string): Promise<T> {
    const response = await apiClient.delete<T>(url);
    return response.data;
  },
};
