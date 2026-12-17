import { Link } from 'react-router-dom';
import { Users, Building2, Hourglass, CalendarDays, CheckCircle2, Ticket } from 'lucide-react';
import { userService, businessService, eventService, bookingService } from '../../services';
import useAsync from '../../hooks/useAsync';
import { DataState, EmptyState, PageHeader, StatCard, StatusBadge } from '../../components/UI';
import { fmtDate, timeAgo } from '../../utils/format';

export default function AdminDashboard() {
  const s = useAsync(async () => { const [users, businesses, events, bookings] = await Promise.all([userService.adminList(), businessService.adminList(), eventService.adminList(), bookingService.adminList()]); return { users, businesses, events, bookings }; }, []);
  return (<><PageHeader title="Admin dashboard" subtitle="Platform activity and items needing attention." />
    <DataState state={s}>{({ users, businesses, events, bookings }) => {
      const pend = businesses.filter((b) => b.status === 'pending');
      return (<>
        <div className="stat-grid"><StatCard icon={Users} label="Users" value={users.length} /><StatCard icon={Building2} label="Businesses" value={businesses.length} /><StatCard icon={Hourglass} label="Pending approvals" value={pend.length} /><StatCard icon={CalendarDays} label="Total events" value={events.length} /><StatCard icon={CheckCircle2} label="Published events" value={events.filter((e) => e.status === 'published').length} /><StatCard icon={Ticket} label="Bookings" value={bookings.length} /></div>
        <div className="row wrap"><Link className="btn" to="/admin/businesses">Review Businesses</Link><Link className="btn secondary" to="/admin/users">Manage Users</Link><Link className="btn secondary" to="/admin/events">Manage Events</Link><Link className="btn secondary" to="/admin/categories">Manage Categories</Link><Link className="btn secondary" to="/admin/bookings">View Bookings</Link><Link className="btn secondary" to="/admin/notifications">Manage Notifications</Link></div>
        <div className="two-col">
          <div className="card"><div style={{ padding: '18px 20px', borderBottom: '1px solid var(--line)' }}><h3>Pending business approvals</h3></div>
            {!pend.length ? <EmptyState icon={CheckCircle2} title="All caught up" text="No businesses are waiting for review." /> : pend.map((b) => (<div key={b._id} className="notif" style={{ alignItems: 'center' }}><div className="body"><b>{b.name}</b><span className="muted">{b.owner?.fullName} &middot; {b.contactEmail}</span></div><Link to="/admin/businesses" className="btn sm">Review</Link></div>))}</div>
          <div className="card"><div style={{ padding: '18px 20px', borderBottom: '1px solid var(--line)' }}><h3>Recent registrations</h3></div>
            {[...users].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map((u) => (<div key={u._id} className="notif"><div className="body"><b>{u.fullName}</b><span className="muted">{u.email}</span></div><div style={{ textAlign: 'right' }}><span className="badge">{u.role}</span><br /><small className="muted">{timeAgo(u.createdAt)}</small></div></div>))}</div>
        </div>
        <div className="card"><div style={{ padding: '18px 20px', borderBottom: '1px solid var(--line)' }}><h3>Recent events</h3></div>
          {[...events].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4).map((e) => (<div key={e._id} className="notif" style={{ alignItems: 'center' }}><img src={e.imageUrl} alt="" style={{ width: 56, height: 40, borderRadius: 8, objectFit: 'cover' }} /><div className="body"><b>{e.title}</b><span className="muted">{e.business?.name} &middot; {fmtDate(e.date)}</span></div><StatusBadge status={e.status} /></div>))}</div></>);
    }}</DataState></>);
}
