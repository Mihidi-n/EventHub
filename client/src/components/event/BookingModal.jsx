import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { Alert, Modal } from '../UI';
import { fmtLongDate, fmtMoney, fmtTime } from '../../utils/format';

// OWNER: Member 6 (Booking)
// The "Confirm your booking" popup. It makes the booking request and, on success,
// sends the user to their Booking Details page.
export default function BookingModal({ event, ticket, quantity, onClose }) {
  const nav = useNavigate(); const toast = useToast();
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const total = ticket.price * quantity;

  const book = async () => {
    setBusy(true); setErr('');
    try {
      const b = await bookingService.create({ eventId: event._id, ticketTypeId: ticket._id, quantity });
      toast('Booking confirmed!', 'ok', `Reference ${b.reference}`);
      nav(`/attendee/bookings/${b._id}`, { state: { justBooked: true } });
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <Modal title="Confirm your booking" subtitle="Simulated payment - nothing will be charged." onClose={() => !busy && onClose()}>
      <div className="stack">
        <div className="card pad" style={{ background: 'var(--snow)' }}>
          <b>{event.title}</b><div className="muted">{fmtLongDate(event.date)} &middot; {fmtTime(event.startTime)}</div>
          <div className="row between" style={{ marginTop: 10 }}><span>{quantity} x {ticket.name}</span><b>{fmtMoney(total)}</b></div>
        </div>
        <Alert type="info">This is a demo. Clicking "Pay & Confirm" simulates a successful payment. Do not enter real card details anywhere on this site.</Alert>
        {err && <Alert type="bad">{err}</Alert>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn secondary" disabled={busy} onClick={onClose}>Cancel</button>
          <button className="btn" disabled={busy} onClick={book}>{busy ? 'Processing...' : `Pay & Confirm ${fmtMoney(total)}`}</button>
        </div>
      </div>
    </Modal>
  );
}