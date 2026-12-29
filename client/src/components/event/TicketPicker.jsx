import { useEffect } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Alert } from '../UI';
import { fmtMoney } from '../../utils/format';

const MAX_PER_BOOKING = 10;

// OWNER: Member 5 (TicketType)
// A "controlled" component: EventDetails keeps the state (which ticket, how many)
// and passes it in. This component only shows the ticket list + quantity + total.
export default function TicketPicker({ tickets, bookable, selectedId, quantity, onSelect, onQuantityChange }) {
  const sel = tickets.find((t) => t._id === selectedId);
  const max = sel ? Math.min(MAX_PER_BOOKING, sel.availableQuantity) : MAX_PER_BOOKING;

  // Live updates (WebSockets) can lower availability or remove a switched-off ticket while viewing the page
  useEffect(() => {
    if (!selectedId) return;
    if (!sel || sel.availableQuantity === 0) onSelect(null);
    else if (quantity > max) onQuantityChange(max);
  }, [selectedId, sel?.availableQuantity, Boolean(sel)]); // eslint-disable-line

  if (!bookable) return null;
  return (
    <>
      {!tickets.length && <Alert type="warn">Tickets are not available yet.</Alert>}
      {tickets.map((t) => (
        <button key={t._id} className={`ticket ${selectedId === t._id ? 'sel' : ''}`} disabled={t.availableQuantity === 0}
          onClick={() => { onSelect(t._id); onQuantityChange(1); }} aria-pressed={selectedId === t._id}>
          <span><b>{t.name}</b><small>{t.availableQuantity === 0 ? 'Sold out' : t.availableQuantity <= 20 ? `Only ${t.availableQuantity} left!` : `${t.availableQuantity} available`}</small></span>
          <span className="p">{fmtMoney(t.price)}</span>
        </button>
      ))}
      {sel && (<>
        <div className="row between"><b>Quantity</b>
          <div className="qty">
            <button onClick={() => onQuantityChange(Math.max(1, quantity - 1))} disabled={quantity <= 1} aria-label="Decrease quantity"><Minus size={16} /></button>
            <span>{quantity}</span>
            <button onClick={() => onQuantityChange(Math.min(max, quantity + 1))} disabled={quantity >= max} aria-label="Increase quantity"><Plus size={16} /></button>
          </div></div>
        <div className="row between" style={{ borderTop: '1px dashed var(--line)', paddingTop: 14 }}><span className="muted">Total</span>
          <b style={{ fontSize: '1.4rem', fontFamily: 'var(--font-head)', color: 'var(--indigo)' }}>{fmtMoney(sel.price * quantity)}</b></div>
      </>)}
    </>
  );
}