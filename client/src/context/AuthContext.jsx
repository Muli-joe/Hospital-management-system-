import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  // 1. Initialize state from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('auth_token');
    const storedUser = localStorage.getItem('auth_user');

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error('Failed to parse stored user data', error);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
      }
    }
    setIsLoading(false);
  }, []);

  // 2. Listen for global unauthorized events (from axiosClient interceptor)
  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
      navigate('/login', { replace: true, state: { message: 'Your session has expired. Please log in again.' } });
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [navigate]);

  // 3. Auth Actions
  const login = useCallback(async (credentials) => {
    setIsLoading(true);
    try {
      // Demo Readiness: If MOCK_MODE is true, bypass API and return mock data
      if (import.meta.env.VITE_MOCK_MODE === 'true') {
        const mockResponse = {
          user: { id: '1', name: 'John Doe', email: 'john@example.com', role: 'PATIENT' },
          token: 'mock-jwt-token-123'
        };
        localStorage.setItem('auth_token', mockResponse.token);
        localStorage.setItem('auth_user', JSON.stringify(mockResponse.user));
        setToken(mockResponse.token);
        setUser(mockResponse.user);
        setIsLoading(false);
        return mockResponse;
      }

      const response = await axiosClient.post('/auth/login', credentials);
      const { user: userData, token: authToken } = response.data;
      
      localStorage.setItem('auth_token', authToken);
      localStorage.setItem('auth_user', JSON.stringify(userData));
      setToken(authToken);
      setUser(userData);
      
      return response.data;
    } catch (error) {
      console.error('Login failed:', error.message);
      throw error; // Let the calling component handle the UI error state
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (userData) => {
    setIsLoading(true);
    try {
      if (import.meta.env.VITE_MOCK_MODE === 'true') {
        // Mock registration success
        setIsLoading(false);
        return { success: true, message: 'Registration successful. Please log in.' };
      }

      const response = await axiosClient.post('/auth/register', userData);
      return response.data;
    } catch (error) {
      console.error('Registration failed:', error.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setToken(null);
    setUser(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  // 4. Role Helper
  const hasRole = useCallback((allowedRoles) => {
    if (!user || !user.role) return false;
    // allowedRoles can be a string or an array of strings
    const rolesArray = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    return rolesArray.includes(user.role);
  }, [user]);

  const value = {
    user,
    token,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    hasRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};