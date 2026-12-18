import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('getfly_token'));
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('getfly_user')); } catch { return null; } });
  const saveSession = data => { localStorage.setItem('getfly_token', data.token); localStorage.setItem('getfly_user', JSON.stringify(data.user)); setToken(data.token); setUser(data.user); };
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    api.get('/auth/me').then(({ data }) => {
      if (!cancelled && data?.user) {
        localStorage.setItem('getfly_user', JSON.stringify(data.user));
        setUser(data.user);
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [token]);
  const login = async credentials => saveSession((await api.post('/auth/login', credentials)).data);
  const register = async details => saveSession((await api.post('/auth/register', details)).data);
  const logout = () => { localStorage.removeItem('getfly_token'); localStorage.removeItem('getfly_user'); setToken(null); setUser(null); };
  const updateUser = next => { localStorage.setItem('getfly_user', JSON.stringify(next)); setUser(next); };
  const value = useMemo(() => ({ token, user, login, register, logout, updateUser }), [token, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
