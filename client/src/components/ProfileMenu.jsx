import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ChevronDown, LayoutDashboard, LogOut, Ticket, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { initials } from '../utils/format';

// Menu entries per role. 4th item = true -> shows the unread-notification badge.
export const menuFor = (role) => ({
  attendee: [['/attendee/profile', 'My Profile', User], ['/attendee/bookings', 'My Bookings', Ticket], ['/attendee/notifications', 'Notifications', Bell, true]],
  organiser: [['/business/dashboard', 'Business Dashboard', LayoutDashboard], ['/business/notifications', 'Notifications', Bell, true]],
  admin: [['/admin/dashboard', 'Admin Dashboard', LayoutDashboard], ['/admin/notifications', 'Notifications', Bell, true]],
}[role] || []);

// Replaces the Login / Register buttons once the user is logged in
export default function ProfileMenu() {
  const { user, logout } = useAuth(); const { unread } = useNotifications();
  const [open, setOpen] = useState(false); const ref = useRef(null);
  useEffect(() => {
    const out = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc); };
  }, []);
  return (
    <div className="profile" ref={ref}>
      <button className="profile-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="true" aria-label={`Profile menu${unread ? `, ${unread} unread notifications` : ''}`}>
        <span className="avatar sm">{initials(user.fullName)}{unread > 0 && <span className="count">{unread > 9 ? '9+' : unread}</span>}</span>
        <span className="pname">{user.fullName.split(' ')[0]}</span><ChevronDown size={15} />
      </button>
      {open && (
        <div className="profile-pop" role="menu">
          <div className="pop-head"><b>{user.fullName}</b><small>{user.email}</small></div>
          {menuFor(user.role).map(([to, label, Icon, badge]) => (
            <Link key={to} to={to} className="pop-item" role="menuitem" onClick={() => setOpen(false)}><Icon size={17} />{label}{badge && unread > 0 && <span className="pop-badge">{unread}</span>}</Link>))}
          <button className="pop-item" role="menuitem" onClick={() => { setOpen(false); logout(); }}><LogOut size={17} />Logout</button>
        </div>)}
    </div>
  );
}
