import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { bookingService } from '../../services';
import useAsync from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog, DataState, DataTable, EmptyState, PageHeader, StatusBadge, Tabs } from '../../components/UI';
import { fmtDate, fmtMoney, isPast } from '../../utils/format';

const kind = (b) => (b.status === 'cancelled' ? 'cancelled' : isPast(b.event.date) ? 'completed' : 'upcoming');
export const canCancel = (b) => b.status !== 'cancelled' && !isPast(b.event.date);

export default function Bookings() {
  const s = useAsync(() => bookingService.mine(), []); const toast = useToast();
  const [tab, setTab] = useState('all'); const [q, setQ] = useState(''); const [target, setTarget] = useState(null);
  const cancel = async () => { try { await bookingService.cancel(target._id); toast('Booking cancelled', 'ok'); setTarget(null); s.reload(true); } catch (e) { toast('Could not cancel', 'bad', e.message); setTarget(null); } };
  return (<>
    <PageHeader title="My Bookings" subtitle="Your complete booking history." action={<Link to="/events" className="btn secondary">Explore Events</Link>} />
    <Tabs value={tab} onChange={setTab} options={[{ value: 'all', label: 'All' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'completed', label: 'Completed' }, { value: 'cancelled', label: 'Cancelled' }]} />
    <div className="card"><div className="toolbar"><input className="input grow" placeholder="Search by reference or event..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search bookings" /></div>
      <DataState state={s} empty={<EmptyState icon={Ticket} title="No bookings yet" text="Once you book tickets, they will appear here." action={<Link to="/events" className="btn">Explore Events</Link>} />}>{(rows) => {
        const f = rows.filter((b) => (tab === 'all' || kind(b) === tab) && (b.reference + b.event.title).toLowerCase().includes(q.toLowerCase()));
        return <DataTable rows={f} columns={[
          { label: 'Reference', render: (b) => <b>{b.reference}</b> },
          { label: 'Event', render: (b) => <div className="cell-event"><img src={b.event.imageUrl} alt="" /><div><b>{b.event.title}</b><div className="muted" style={{ fontSize: '.8rem' }}>{fmtDate(b.event.date)}</div></div></div> },
          { label: 'Ticket', render: (b) => `${b.ticketType?.name} x ${b.quantity}` },
          { label: 'Total', render: (b) => fmtMoney(b.totalAmount) }, { label: 'Booked on', render: (b) => fmtDate(b.createdAt.slice(0, 10)) },
          { label: 'Status', render: (b) => <StatusBadge status={b.status === 'confirmed' ? kind(b) === 'completed' ? 'completed' : 'confirmed' : b.status} /> },
          { label: 'Actions', render: (b) => <div className="actions"><Link to={`/attendee/bookings/${b._id}`} className="btn sm secondary">View Details</Link>{canCancel(b) && <button className="btn sm danger" onClick={() => setTarget(b)}>Cancel Booking</button>}</div> }]} />;
      }}</DataState></div>
    <ConfirmDialog open={!!target} title="Cancel this booking?" message={target && `Booking ${target.reference} for ${target.event.title} will be cancelled and the tickets returned to the pool.`} confirmLabel="Yes, cancel booking" onConfirm={cancel} onCancel={() => setTarget(null)} />
  </>);
}
