import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Ticket, Bell, User, CalendarDays, Layers, Users, Building2, Tags, ClipboardList, Menu, LogOut, Home, Store, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import NotificationBell from './NotificationBell';
import { StatusBadge, Alert } from './UI';
import useAsync from '../hooks/useAsync';
import { businessService } from '../services';
import { initials } from '../utils/format';
import Logo from './Logo';

const MENUS = {
  organiser: { title: 'Business', home: '/business/dashboard', notif: '/business/notifications', links: [
    ['/business/dashboard', 'Dashboard', LayoutDashboard], ['/business/events', 'My Events', CalendarDays], ['/business/bookings', 'Bookings', ClipboardList], ['/business/notifications', 'Notifications', Bell], ['/business/profile', 'Business Profile', Building2]] },
  admin: { title: 'Admin', home: '/admin/dashboard', notif: '/admin/notifications', links: [
    ['/admin/dashboard', 'Dashboard', LayoutDashboard], ['/admin/users', 'Users', Users], ['/admin/businesses', 'Business Approval', Building2], ['/admin/events', 'Events', CalendarDays], ['/admin/categories', 'Categories', Tags], ['/admin/bookings', 'Bookings', Ticket], ['/admin/notifications', 'Notifications', Bell]] },
};

// Business approval banner shown across the organiser portal (spec: BusinessLayout shows approval status)
function ApprovalBanner() {
  const s = useAsync(() => businessService.getMine(), []);
  if (s.loading) return null;
  const b = s.data;
  if (!b) return <Alert type="warn">Complete your <Link to="/business/setup" style={{ fontWeight: 700, textDecoration: 'underline' }}>business profile</Link> and submit it for approval to start publishing events.</Alert>;
  if (b.status === 'pending') return <Alert type="warn">Your business profile is <StatusBadge status="pending" /> &mdash; an administrator is reviewing it. You can create draft events in the meantime.</Alert>;
  if (b.status === 'rejected') return <Alert type="bad">Your business was rejected: {b.rejectionReason || 'no reason given'}. <Link to="/business/profile" style={{ fontWeight: 700, textDecoration: 'underline' }}>Update your profile</Link> and resubmit.</Alert>;
  return null;
}

export default function DashboardLayout({ role }) {
  const { user, logout } = useAuth(); const { unread } = useNotifications(); const [open, setOpen] = useState(false);
  const m = MENUS[role];
  return (
    <div className="dash">
      <aside className={`sidebar ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
        <Link to="/" className="logo"><Logo variant="white" /></Link>
        <div className="side-label">{m.title} menu</div>
        {m.links.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === '/events'} className={({ isActive }) => `side-link ${isActive && to !== '/events' ? 'active' : ''}`}><Icon size={18} />{label}{label === 'Notifications' && unread > 0 && <span className="badge" style={{ marginLeft: 'auto' }}>{unread}</span>}</NavLink>))}
        <div className="side-label">Quick links</div>
        <Link to="/" className="side-link"><Home size={18} /> Public website</Link>
        {role === 'organiser' && <Link to="/business/events/create" className="side-link"><Store size={18} /> Create event</Link>}
        <div className="side-user"><span className="avatar">{initials(user.fullName)}</span><div style={{ minWidth: 0, flex: 1 }}><b style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.fullName}</b><small style={{ color: 'var(--lav)', textTransform: 'capitalize' }}>{role === 'organiser' ? 'Business organiser' : role}</small></div>
          <button className="icon-btn" style={{ background: 'rgba(165,165,223,.2)', color: '#fff' }} onClick={logout} aria-label="Logout"><LogOut size={16} /></button></div>
      </aside>
      <div className="dash-main">
        <div className="topbar">
          <button className="icon-btn side-toggle" onClick={() => setOpen(!open)} aria-label="Menu"><Menu size={20} /></button>
          <span className="muted" style={{ fontWeight: 600 }}>Welcome back, {user.fullName.split(' ')[0]}</span>
          <NotificationBell to={m.notif} />
        </div>
        <main className="dash-content">{role === 'organiser' && <ApprovalBanner />}<Outlet /></main>
      </div>
    </div>
  );
}
