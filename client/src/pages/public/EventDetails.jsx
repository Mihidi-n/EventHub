import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Calendar, ChevronDown, Clock, MapPin, Tag, User, Lock, Zap, ShieldCheck } from 'lucide-react';
import { eventService } from '../../services';
import { onSocket } from '../../services/socket';
import useAsync from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { DataState, EventImage, StatusBadge, Alert, BackLink } from '../../components/UI';
import { fmtLongDate, fmtTime } from '../../utils/format';
import BusinessLogo from '../../components/BusinessLogo';
import TicketPicker from '../../components/event/TicketPicker';
import BookingModal from '../../components/event/BookingModal';
import { BOOKING_POLICY } from '../../config';

function BookingPolicy() {
  const [open, setOpen] = useState(false);
  const shown = open ? BOOKING_POLICY : BOOKING_POLICY.slice(0, 2);
  return (
    <section className="card pad policy" aria-label="Booking policy">
      <h3>Booking policy</h3>
      <ul>{shown.map((t) => <li key={t}>{t}</li>)}</ul>
      <button className="btn ghost sm" style={{ paddingLeft: 0 }} onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'See less' : 'See more'} <ChevronDown size={16} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: '.2s' }} /></button>
    </section>
  );
}

// OWNER: Member 3 (Event). This page = event info + layout.
// Ticket list      -> components/event/TicketPicker.jsx (Member 5)
// Booking popup    -> components/event/BookingModal.jsx (Member 6)
export default function EventDetails() {
  const { eventId } = useParams(); const { user } = useAuth(); const loc = useLocation();
  const state = useAsync(() => eventService.get(eventId), [eventId]);
  const [ticketId, setTicketId] = useState(null); const [qty, setQty] = useState(1); const [payOpen, setPayOpen] = useState(false);

  // Live ticket availability via WebSockets: when someone else books, this page updates instantly.
  useEffect(() => {
    const off = onSocket('tickets:updated', (p) => { if (p.eventId === eventId) state.setData((e) => (e ? { ...e, ticketTypes: p.ticketTypes } : e)); });
    return () => { if (typeof off === 'function') off(); };
  }, [eventId]); // eslint-disable-line

  return (
    <DataState state={state}>{(e) => {
      const tickets = e.ticketTypes || []; const sel = tickets.find((t) => t._id === ticketId);
      const bookable = e.status === 'published'; const soldOut = tickets.length > 0 && tickets.every((t) => t.availableQuantity === 0);
      return (<>
        <div className="banner"><EventImage src={e.imageUrl} alt={e.title} />
          <div className="txt container"><BackLink to="/events"><span style={{ color: '#fff' }}>Back to Events</span></BackLink>
            <div className="row wrap"><span className="badge" style={{ background: 'rgba(245,242,255,.2)', color: '#fff' }}>{e.category?.name}</span>{e.status !== 'published' && <StatusBadge status={e.status} />}{soldOut && <span className="badge bad">Sold out</span>}</div>
            <h1>{e.title}</h1></div></div>
        <div className="container detail-grid">
          <div>
            <div className="meta-list">
              <div className="meta"><Calendar size={15} /> {fmtLongDate(e.date)}</div>
              <div className="meta"><Clock size={15} /> {fmtTime(e.startTime)} - {fmtTime(e.endTime)}</div>
              <div className="meta"><MapPin size={15} /> {e.location}</div>
              <div className="meta"><Tag size={15} /> {e.category?.name}</div>
              <div className="meta"><User size={15} /> Hosted by {e.business?.name}</div>
            </div>
            <div style={{ whiteSpace: 'pre-line', color: 'var(--muted)' }}>{e.description}</div>
            <BookingPolicy />
            <div className="card pad" style={{ marginTop: 20, display: 'flex', gap: 16, alignItems: 'center' }}>
              <BusinessLogo business={e.business} size={60} />
              <div><small className="muted">Organised by</small><h3 style={{ fontSize: '1.1rem' }}>{e.business?.name}</h3><p className="muted" style={{ fontSize: '.9rem' }}>{e.business?.description}</p></div>
            </div>
          </div>

          <aside className="card sticky-box stack">
            <h3>Select tickets</h3>
            {e.status === 'cancelled' && <Alert type="bad">This event has been cancelled. Booking is closed.</Alert>}
            {e.status === 'completed' && <Alert type="info">This event has ended.</Alert>}

            <TicketPicker tickets={tickets} bookable={bookable} selectedId={ticketId} quantity={qty} onSelect={setTicketId} onQuantityChange={setQty} />

            {bookable && (soldOut ? <button className="btn danger block soldout" disabled>Sold Out</button> : !user ? (<Link to="/login" state={{ from: loc.pathname }} className="btn block"><Lock size={16} /> Login to Book</Link>)
              : user.role !== 'attendee' ? <Alert type="info">Only attendee accounts can book tickets.</Alert>
              : <button className="btn block" disabled={!sel} onClick={() => setPayOpen(true)}><Zap size={16} /> Book Tickets</button>)}
            {bookable && !soldOut && !sel && tickets.length > 0 && <p className="muted" style={{ fontSize: '.82rem', textAlign: 'center' }}>Choose a ticket type to continue</p>}
            <p className="muted" style={{ fontSize: '.78rem', display: 'flex', gap: 6 }}><ShieldCheck size={15} style={{ flex: 'none' }} /> Demo payment only - no real card is charged.</p>
          </aside>
        </div>

        {payOpen && sel && <BookingModal event={e} ticket={sel} quantity={qty} onClose={() => setPayOpen(false)} />}
      </>);
    }}</DataState>
  );
}