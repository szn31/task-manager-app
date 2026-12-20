import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi, setAuthToken, setUnauthorizedHandler } from '../api/client.js';
import { useToast } from './ToastContext.jsx';

// The JWT lives in memory (React state + the API client) and is mirrored to
// sessionStorage so a page refresh keeps the session. sessionStorage is cleared
// when the tab closes. See README "Security notes" for the trade-offs.
const STORAGE_KEY = 'taskflow_token';
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const readStoredToken = () => {
  try { return sessionStorage.getItem(STORAGE_KEY); } catch { return null; }
};

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const toast = useToast();
  const initialToken = readStoredToken();
  if (initialToken) setAuthToken(initialToken); // make sure first requests carry the token

  const [token, setToken] = useState(initialToken);
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(Boolean(initialToken));

  const clearSession = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  }, []);

  const startSession = useCallback((newToken, newUser) => {
    setAuthToken(newToken);
    setToken(newToken);
    setUser(newUser);
    try { sessionStorage.setItem(STORAGE_KEY, newToken); } catch { /* ignore */ }
  }, []);

  const logout = useCallback(() => {
    clearSession();
    navigate('/login', { replace: true });
  }, [clearSession, navigate]);

  // Any 401 on a protected request (expired/invalid token) logs the user out.
  useEffect(() => {
    setUnauthorizedHandler((err) => {
      clearSession();
      toast.error(err.code === 'TOKEN_EXPIRED' ? 'Your session has expired. Please log in again.' : 'You have been signed out. Please log in again.');
      navigate('/login', { replace: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession, navigate, toast]);

  // Validate a stored token on first load.
  useEffect(() => {
    if (!initialToken) return;
    let cancelled = false;
    authApi.me()
      .then((data) => { if (!cancelled) setUser(data.user); })
      .catch(() => { /* 401 handler already cleared the session; network errors fall through */ })
      .finally(() => { if (!cancelled) setInitializing(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    startSession(data.token, data.user);
    return data.user;
  }, [startSession]);

  const signup = useCallback(async (payload) => {
    const data = await authApi.signup(payload);
    startSession(data.token, data.user);
    return data.user;
  }, [startSession]);

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token), initializing, login, signup, logout }),
    [token, user, initializing, login, signup, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
