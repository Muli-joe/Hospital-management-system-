
import axios from 'axios';

export const TOKEN_KEY = 'token';
export const UNAUTHORIZED_EVENT = 'auth:unauthorized';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Attach the current JWT to each request.
// Also remember which token was used for this particular request.
axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);

  config._authToken = token;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }

  return config;
});

// Handle unauthorized responses without clearing a newer session.
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const config = error.config;
    const url = config?.url ?? '';

    const isAuthAttempt =
      url.startsWith('/auth/login') ||
      url.startsWith('/auth/register');

    if (error.response?.status === 401 && !isAuthAttempt) {
      const requestToken = config?._authToken;
      const currentToken = localStorage.getItem(TOKEN_KEY);

      // Only invalidate the session if the failed request
      // belongs to the session that is currently active.
      if (requestToken && requestToken === currentToken) {
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
