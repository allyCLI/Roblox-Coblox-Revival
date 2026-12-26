import React, { createContext, useContext, useEffect, useState } from 'react';
import api from './client';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = api.token();
    if (!t) { setLoading(false); return; }
    api.me().then(d => setUser(d.user)).catch(() => api.setToken(null)).finally(() => setLoading(false));
  }, []);

  const login = async (creds) => {
    const d = await api.login(creds);
    api.setToken(d.token);
    setUser(d.user);
    return d.user;
  };
  const register = async (creds) => {
    const d = await api.register(creds);
    api.setToken(d.token);
    setUser(d.user);
    return d.user;
  };
  const logout = () => { api.setToken(null); setUser(null); };
  const refresh = async () => { const d = await api.me(); setUser(d.user); };

  return <Ctx.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</Ctx.Provider>;
}

export function useAuth() { return useContext(Ctx); }
