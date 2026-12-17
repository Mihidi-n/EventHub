import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { notificationService } from '../services';
import { onSocket } from '../services/socket';
import { useToast } from './ToastContext';

const Ctx = createContext({ items: [], unread: 0 });
export const useNotifications = () => useContext(Ctx);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);

  const reload = useCallback(() => { if (user && user.role) notificationService.mine().then(setItems).catch(() => {}); }, [user]);
  useEffect(() => { if (user) reload(); else setItems([]); }, [user, reload]);

  // Real-time: server pushes 'notification:new' to the logged-in user's room
  useEffect(() => {
    if (!user) return undefined;
    return onSocket('notification:new', (n) => {
      if (n.recipient && n.recipient !== user._id) return;
      setItems((prev) => (prev.some((p) => p._id === n._id) ? prev : [n, ...prev]));
      toast(n.title, 'info', n.message);
    });
  }, [user, toast]);

  const value = useMemo(() => ({
    items, unread: items.filter((n) => !n.isRead).length, reload,
    markRead: async (id) => { await notificationService.markRead(id); setItems((p) => p.map((n) => (n._id === id ? { ...n, isRead: true } : n))); },
    markAllRead: async () => { await notificationService.markAllRead(); setItems((p) => p.map((n) => ({ ...n, isRead: true }))); },
    remove: async (id) => { await notificationService.remove(id); setItems((p) => p.filter((n) => n._id !== id)); },
  }), [items, reload]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
