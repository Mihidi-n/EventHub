import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Trash2, Check, CheckCheck } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { PageHeader, Tabs, EmptyState } from './UI';
import { fmtDateTime } from '../utils/format';
import { useToast } from '../context/ToastContext';

// Shared by the attendee and organiser notification pages. role: 'attendee' | 'organiser'
export default function NotificationList({ role }) {
  const { items, unread, markRead, markAllRead, remove } = useNotifications(); const toast = useToast();
  const [tab, setTab] = useState('all');
  const rows = tab === 'unread' ? items.filter((n) => !n.isRead) : items;
  const bookingLink = (n) => (role === 'attendee' ? `/attendee/bookings/${n.relatedBooking}` : '/business/bookings');
  const act = async (fn, msg) => { try { await fn(); msg && toast(msg); } catch (e) { toast('Action failed', 'bad', e.message); } };
  return (<>
    <PageHeader title="Notifications" subtitle={`${unread} unread`} action={<button className="btn secondary" disabled={!unread} onClick={() => act(markAllRead, 'All marked as read')}><CheckCheck size={16} /> Mark All as Read</button>} />
    <Tabs value={tab} onChange={setTab} options={[{ value: 'all', label: 'All' }, { value: 'unread', label: `Unread (${unread})` }]} />
    <div className="card">
      {!rows.length ? <EmptyState icon={Bell} title="You're all caught up" text="New booking and event updates will show up here in real time." /> :
        rows.map((n) => (
          <div key={n._id} className={`notif ${n.isRead ? '' : 'unread'}`}>
            <span className="dot" />
            <div className="body"><b>{n.title} <span className="badge" style={{ marginLeft: 6 }}>{n.type}</span></b><span className="muted">{n.message}</span>
              <div className="row wrap" style={{ marginTop: 6, gap: 14, fontSize: '.8rem' }}><span className="muted">{fmtDateTime(n.createdAt)}</span>
                {n.relatedBooking && <Link to={bookingLink(n)} style={{ color: 'var(--violet)', fontWeight: 700 }}>View Booking</Link>}
                {n.relatedEvent && <Link to={role === 'organiser' ? `/business/events/${n.relatedEvent}/edit` : `/events/${n.relatedEvent}`} style={{ color: 'var(--violet)', fontWeight: 700 }}>View Event</Link>}</div></div>
            <div className="actions">{!n.isRead && <button className="icon-btn" title="Mark as read" onClick={() => act(() => markRead(n._id))}><Check size={16} /></button>}
              <button className="icon-btn" title="Delete" onClick={() => act(() => remove(n._id), 'Notification deleted')}><Trash2 size={16} /></button></div>
          </div>))}
    </div></>);
}
