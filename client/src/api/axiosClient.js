import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const MOCK_MODE = import.meta.env.VITE_MOCK_MODE === 'true';

const axiosClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach Auth Token
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Demo Readiness: Log mock mode warnings
    if (MOCK_MODE) {
      console.warn('⚠️ [MOCK MODE] Axios request intercepted:', config.url);
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle Errors Gracefully
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const originalRequest = error.config;

    // Handle 401 Unauthorized (Token expired or invalid)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      // Clear stale auth data
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      
      // Dispatch custom event so AuthContext can react and redirect
      window.dispatchEvent(new Event('auth:unauthorized'));
      
      return Promise.reject(new Error('Session expired. Please log in again.'));
    }

    // Format error for UI components (loading/error states)
    const errorMessage = 
      error.response?.data?.message || 
      error.message || 
      'An unexpected error occurred. Please try again.';

    // Demo Readiness: If backend is unreachable, provide a clear, non-crashing warning
    if (error.code === 'ERR_NETWORK') {
      console.error('🚨 Network Error: Is the backend running at', API_URL, '?');
    }

    return Promise.reject({ 
      status: error.response?.status, 
      message: errorMessage,
      data: error.response?.data 
    });
  }
);

export default axiosClient;