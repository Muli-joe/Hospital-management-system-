
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  const [loading, setLoading] = useState(
    () => !!localStorage.getItem(TOKEN_KEY)
  );

  // Each new authentication operation invalidates older requests.
  const sessionVersion = useRef(0);

  // Restore the saved session when the application loads.
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    const currentVersion = ++sessionVersion.current;

    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    axiosClient
      .get('/auth/me')
      .then(({ data }) => {
        const sessionIsStillCurrent =
          sessionVersion.current === currentVersion &&
          localStorage.getItem(TOKEN_KEY) === token;

        if (sessionIsStillCurrent) {
          setUser(data);
        }
      })
      .catch(() => {
        const sessionIsStillCurrent =
          sessionVersion.current === currentVersion &&
          localStorage.getItem(TOKEN_KEY) === token;

        if (sessionIsStillCurrent) {
          localStorage.removeItem(TOKEN_KEY);
          setUser(null);
        }
      })
      .finally(() => {
        if (sessionVersion.current === currentVersion) {
          setLoading(false);
        }
      });

    return () => {
      // Prevent this request from updating state after unmount.
      if (sessionVersion.current === currentVersion) {
        sessionVersion.current++;
      }
    };
  }, []);

  // Handle expired or invalid authentication tokens.
  useEffect(() => {
    const onUnauthorized = () => {
      sessionVersion.current++;
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setLoading(false);
      navigate('/login', { replace: true });
    };

    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);

    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    };
  }, [navigate]);

  // Clear the previous session before starting a new one.
  const clearSession = useCallback(() => {
    sessionVersion.current++;
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  // Login accepts: { email, password }.
  const login = useCallback(
    async ({ email, password }) => {
      clearSession();

      const currentVersion = sessionVersion.current;
      setLoading(true);

      try {
        const { data } = await axiosClient.post('/auth/login', {
          email: email.trim(),
          password,
        });

        if (sessionVersion.current !== currentVersion) {
          throw new Error('Login was cancelled by a newer session operation.');
        }

        localStorage.setItem(TOKEN_KEY, data.accessToken);
        setUser(data.user);

        return data.user;
      } finally {
        if (sessionVersion.current === currentVersion) {
          setLoading(false);
        }
      }
    },
    [clearSession]
  );

  // Registration creates an account but does not log the user in.
  const register = useCallback(
    async ({ name, email, password, role }) => {
      clearSession();

      const currentVersion = sessionVersion.current;
      setLoading(true);

      try {
        const { data } = await axiosClient.post('/auth/register', {
          name: name.trim(),
          email: email.trim(),
          password,
          role,
        });

        if (sessionVersion.current !== currentVersion) {
          throw new Error('Registration was interrupted by another session operation.');
        }

        // Do not save any token returned by registration.
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);

        return data;
      } finally {
        if (sessionVersion.current === currentVersion) {
          setLoading(false);
        }
      }
    },
    [clearSession]
  );

  const logout = useCallback(() => {
    clearSession();
    setLoading(false);
    navigate('/login', { replace: true });
  }, [clearSession, navigate]);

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
