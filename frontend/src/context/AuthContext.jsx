import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../lib/api.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'blog_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/users/me')
      .then((response) => setUser(response.data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => {
    const storeSession = (response) => {
      localStorage.setItem(TOKEN_KEY, response.data.token);
      setUser(response.data.user);
      return response.data.user;
    };

    return {
      user,
      loading,
      isAuthenticated: Boolean(user),
      login: async (credentials) =>
        storeSession(await api.post('/auth/login', credentials)),
      register: async (details) =>
        storeSession(await api.post('/auth/register', details)),
      logout: () => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      },
      setUser,
    };
  }, [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
