import { Link } from 'react-router-dom';
import { CalendarDays, CheckCircle2, ClipboardList, Ticket, Boxes, Banknote, Plus, Ticket as T2 } from 'lucide-react';
import { eventService, bookingService } from '../../services';
import useAsync from '../../hooks/useAsync';
import { DataState, EmptyState, PageHeader, StatCard, StatusBadge } from '../../components/UI';
import { fmtDate, fmtMoney, timeAgo } from '../../utils/format';

export default function OrganiserDashboard() {
  const s = useAsync(async () => { const [events, bookings] = await Promise.all([eventService.mine(), bookingService.organiserList()]); return { events, bookings }; }, []);
  return (<>
    <PageHeader title="Organiser dashboard" subtitle="Your business, events and ticket activity." action={<div className="row wrap"><Link to="/business/events" className="btn secondary">View All Events</Link><Link to="/business/events/create" className="btn"><Plus size={16} /> Create New Event</Link></div>} />
    <DataState state={s}>{({ events, bookings }) => {
      const ok = bookings.filter((b) => b.status === 'confirmed');
      const sold = events.reduce((n, e) => n + (e.ticketsSold || 0), 0); const left = events.filter((e) => e.status === 'published').reduce((n, e) => n + (e.ticketsAvailable || 0), 0);
      const upcoming = events.filter((e) => ['published', 'draft'].includes(e.status) && e.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.date.localeCompare(b.date));
      return (<>
        <div className="stat-grid"><StatCard icon={CalendarDays} label="Total events" value={events.length} /><StatCard icon={CheckCircle2} label="Published events" value={events.filter((e) => e.status === 'published').length} />
          <StatCard icon={ClipboardList} label="Bookings" value={ok.length} /><StatCard icon={Ticket} label="Tickets sold" value={sold} /><StatCard icon={Boxes} label="Remaining tickets" value={left} /><StatCard icon={Banknote} label="Est. revenue" value={fmtMoney(ok.reduce((n, b) => n + b.totalAmount, 0))} /></div>
        <div className="two-col">
          <div className="card"><div className="row between" style={{ padding: '18px 20px', borderBottom: '1px solid var(--line)' }}><h3>Upcoming events</h3><Link to="/business/events" className="btn ghost sm">View All Events</Link></div>
            {!upcoming.length ? <EmptyState icon={CalendarDays} title="No upcoming events" action={<Link to="/business/events/create" className="btn">Create New Event</Link>} /> : upcoming.slice(0, 5).map((e) => (
              <div key={e._id} className="notif" style={{ alignItems: 'center' }}><img src={e.imageUrl} alt="" style={{ width: 64, height: 48, borderRadius: 10, objectFit: 'cover' }} /><div className="body"><b>{e.title}</b><span className="muted">{fmtDate(e.date)} &middot; {e.ticketsSold} sold / {e.ticketsSold + e.ticketsAvailable}</span></div><StatusBadge status={e.status} /><Link className="btn sm secondary" to={`/business/events/${e._id}/tickets`}>Manage Tickets</Link></div>))}</div>
          <div className="card"><div className="row between" style={{ padding: '18px 20px', borderBottom: '1px solid var(--line)' }}><h3>Recent bookings</h3><Link to="/business/bookings" className="btn ghost sm">View Bookings</Link></div>
            {!bookings.length ? <EmptyState icon={T2} title="No bookings yet" /> : bookings.slice(0, 5).map((b) => (<div key={b._id} className="notif"><div className="body"><b>{b.attendee?.fullName} &middot; {b.reference}</b><span className="muted" style={{ fontSize: '.88rem' }}>{b.quantity} x {b.ticketType?.name} - {b.event?.title}</span><small className="muted">{timeAgo(b.createdAt)}</small></div><b>{fmtMoney(b.totalAmount)}</b></div>))}</div>
        </div></>);
    }}</DataState>
  </>);
}
