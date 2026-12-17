import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services';
import { connectSocket, disconnectSocket } from '../services/socket';
import { TOKEN_KEY, USER_KEY } from '../config';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const homeFor = (role) => ({ attendee: '/', organiser: '/business/dashboard', admin: '/admin/dashboard' }[role] || '/');

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; } });
  const [loading, setLoading] = useState(!!localStorage.getItem(TOKEN_KEY));

  const persist = useCallback(({ token, user: u }) => {
    localStorage.setItem(TOKEN_KEY, token); localStorage.setItem(USER_KEY, JSON.stringify(u)); setUser(u); connectSocket(); return u;
  }, []);
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); setUser(null); disconnectSocket();
  }, []);
  const updateUser = useCallback((u) => { localStorage.setItem(USER_KEY, JSON.stringify(u)); setUser(u); }, []);

  // validate the stored session on first load
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    authService.me().then((u) => { updateUser(u); connectSocket(); }).catch(logout).finally(() => setLoading(false));
  }, [logout, updateUser]);
  useEffect(() => { window.addEventListener('auth:expired', logout); return () => window.removeEventListener('auth:expired', logout); }, [logout]);

  const value = useMemo(() => ({
    user, loading, logout, updateUser,
    login: async (email, password, portal) => persist(await authService.login(email, password, portal)),
    registerAttendee: async (b) => persist(await authService.registerAttendee(b)),
    registerBusiness: async (b) => persist(await authService.registerBusiness(b)),
  }), [user, loading, logout, updateUser, persist]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
