import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { timeAgo } from '../utils/format';

export default function NotificationBell({ to }) {
  const { items, unread, markRead } = useNotifications(); const [open, setOpen] = useState(false); const ref = useRef(null);
  useEffect(() => { const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  return (
    <div className="bell" ref={ref}>
      <button className="icon-btn" onClick={() => setOpen(!open)} aria-label={`Notifications (${unread} unread)`}><Bell size={19} />{unread > 0 && <span className="count">{unread}</span>}</button>
      {open && (<div className="bell-pop"><header><span>Notifications</span><Link to={to} onClick={() => setOpen(false)} style={{ color: 'var(--violet)', fontSize: '.85rem' }}>View all</Link></header>
        {items.slice(0, 5).map((n) => (<div key={n._id} className={`mini-notif ${n.isRead ? '' : 'unread'}`} onClick={() => markRead(n._id)}><b>{n.title}</b><div className="muted">{n.message}</div><small className="muted">{timeAgo(n.createdAt)}</small></div>))}
        {!items.length && <div className="empty" style={{ padding: 24 }}>No notifications</div>}</div>)}
    </div>
  );
}
