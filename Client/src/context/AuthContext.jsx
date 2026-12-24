import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { api, ensureCsrfToken, extractErrorMessage } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const location = useLocation();
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/session');
      setAdmin(data?.authenticated ? data.user : null);
    } catch {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Only probe protected /auth/me when inside administrator routes so guest storefront stays free of 401 console noise
    if (location.pathname.startsWith('/admin')) {
      checkSession();
    } else {
      setLoading(false);
    }
  }, [location.pathname, checkSession]);

  const login = useCallback(async (username, password) => {
    await ensureCsrfToken().catch(() => {});
    try {
      const { data } = await api.post('/auth/login', { username, password });
      setAdmin(data.user);
      return { ok: true, user: data.user };
    } catch (err) {
      return { ok: false, error: extractErrorMessage(err, 'Invalid username or password.') };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local auth state regardless
    } finally {
      setAdmin(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ admin, setAdmin, loading, login, logout, checkSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
