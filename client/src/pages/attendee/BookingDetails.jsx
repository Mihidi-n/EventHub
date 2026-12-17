import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Calendar, MapPin, Clock, ShieldCheck } from 'lucide-react';
import { bookingService } from '../../services';
import useAsync from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { Alert, BackLink, ConfirmDialog, DataState, StatusBadge } from '../../components/UI';
import { fmtDateTime, fmtLongDate, fmtMoney, fmtTime } from '../../utils/format';
import { canCancel } from './Bookings';

export default function BookingDetails() {
  const { bookingId } = useParams(); const { state: nav } = useLocation(); const toast = useToast();
  const s = useAsync(() => bookingService.get(bookingId), [bookingId]); const [ask, setAsk] = useState(false);
  const cancel = async () => { try { await bookingService.cancel(bookingId); toast('Booking cancelled'); s.reload(true); } catch (e) { toast('Could not cancel', 'bad', e.message); } setAsk(false); };
  return (<DataState state={s}>{(b) => {
    const ok = b.status === 'confirmed';
    return (<div className="stack" style={{ maxWidth: 860 }}>
      <BackLink to="/attendee/bookings">Back to My Bookings</BackLink>
      <div className="confirm-banner" style={!ok ? { background: b.status === 'cancelled' ? 'var(--bad)' : 'var(--warn)' } : {}}>
        {ok ? <CheckCircle2 size={48} /> : <XCircle size={48} />}
        <div style={{ flex: 1 }}><h2>{nav?.justBooked ? 'Booking confirmed!' : ok ? 'Your booking is confirmed' : `Booking ${b.status}`}</h2><p style={{ color: 'var(--mist)' }}>{ok ? 'Show this reference at the venue entrance.' : 'This booking is no longer active.'}</p></div>
        <div style={{ textAlign: 'right' }}><small style={{ color: 'var(--mist)' }}>Booking reference</small><div className="ref">{b.reference}</div></div></div>
      <div className="card pad">
        <div className="row" style={{ gap: 18, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <img src={b.event.imageUrl} alt="" style={{ width: 200, borderRadius: 14, aspectRatio: '16/11', objectFit: 'cover' }} />
          <div className="stack" style={{ flex: 1, gap: 8, minWidth: 240 }}><h2>{b.event.title}</h2><div className="meta"><Calendar size={16} />{fmtLongDate(b.event.date)}</div><div className="meta"><Clock size={16} />{fmtTime(b.event.startTime)}</div><div className="meta"><MapPin size={16} />{b.event.location}</div><Link to={`/events/${b.event._id}`} style={{ color: 'var(--violet)', fontWeight: 700 }}>View event page</Link></div></div>
        <table className="tbl" style={{ marginTop: 22 }}><tbody>
          <tr><td className="muted">Ticket type</td><td><b>{b.ticketType?.name}</b></td></tr><tr><td className="muted">Quantity</td><td><b>{b.quantity}</b></td></tr>
          <tr><td className="muted">Price per ticket</td><td>{fmtMoney(b.ticketType?.price)}</td></tr><tr><td className="muted">Total amount</td><td><b style={{ fontSize: '1.2rem' }}>{fmtMoney(b.totalAmount)}</b></td></tr>
          <tr><td className="muted">Booking date</td><td>{fmtDateTime(b.createdAt)}</td></tr><tr><td className="muted">Status</td><td><StatusBadge status={b.status} /></td></tr></tbody></table>
        <div style={{ marginTop: 16 }}><Alert type="info"><ShieldCheck size={18} style={{ flex: 'none' }} /> Simulated payment: no real payment was taken for this booking.</Alert></div></div>
      <div className="row wrap"><Link to="/attendee/bookings" className="btn secondary">Back to My Bookings</Link><Link to="/events" className="btn">Explore More Events</Link>{canCancel(b) && <button className="btn danger" onClick={() => setAsk(true)}>Cancel Booking</button>}</div>
      <ConfirmDialog open={ask} title="Cancel this booking?" message="The tickets will be released and this cannot be undone." confirmLabel="Yes, cancel booking" onConfirm={cancel} onCancel={() => setAsk(false)} />
    </div>);
  }}</DataState>);
}
