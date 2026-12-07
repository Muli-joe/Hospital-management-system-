
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useNavigate } from 'react-router-dom';
import axiosClient, {
  TOKEN_KEY,
  UNAUTHORIZED_EVENT,
} from '../api/axiosClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);

  // Restore the saved session when the application loads.
  const [loading, setLoading] = useState(
    () => !!localStorage.getItem(TOKEN_KEY)
  );

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;

    axiosClient
      .get('/auth/me')
      .then(({ data }) => setUser(data))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
      })
      .finally(() => setLoading(false));
  }, []);

  // Handle expired or invalid authentication tokens.
  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      navigate('/login', { replace: true });
    };

    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);

    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    };
  }, [navigate]);

  // Save the authenticated user's session.
  const saveSession = useCallback(({ accessToken, user: nextUser }) => {
    localStorage.setItem(TOKEN_KEY, accessToken);
    setUser(nextUser);

    return nextUser;
  }, []);

  // Login accepts an object: { email, password }.
  const login = useCallback(
    async ({ email, password }) => {
      const { data } = await axiosClient.post('/auth/login', {
        email: email.trim(),
        password,
      });

      return saveSession(data);
    },
    [saveSession]
  );

  // Registration accepts an object: { name, email, password, role }.
  const register = useCallback(
    async ({ name, email, password, role }) => {
      const { data } = await axiosClient.post('/auth/register', {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });

      return saveSession(data);
    },
    [saveSession]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    navigate('/login');
  }, [navigate]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: !!user,
      login,
      register,
      logout,
    }),
    [user, loading, login, register, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
