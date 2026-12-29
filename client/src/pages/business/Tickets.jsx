import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Ticket, Power } from 'lucide-react';
import { eventService, ticketService } from '../../services';
import { onSocket } from '../../services/socket';
import http, { data as unwrap } from '../../services/http';
import { USE_MOCK } from '../../config';
import useAsync from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { Alert, BackLink, ConfirmDialog, DataState, DataTable, EmptyState, FormField, Modal, PageHeader, StatusBadge } from '../../components/UI';
import { fmtMoney, fmtDate } from '../../utils/format';
import { hasErrors, rules, validate } from '../../utils/validate';

const num = (min) => (v) => (v !== '' && !Number.isNaN(Number(v)) && Number(v) >= min ? '' : `Enter a number ${min === 0 ? '0 or more' : `of at least ${min}`}`);

export default function Tickets() {
  const { eventId } = useParams(); const toast = useToast();
  const ev = useAsync(() => eventService.get(eventId), [eventId]);
  const s = useAsync(() => ticketService.forEvent(eventId), [eventId]);
  // money earned per ticket type (confirmed bookings). Mock mode has no stats endpoint, so we estimate price x sold.
  const st = useAsync(() => (USE_MOCK ? Promise.resolve(null) : unwrap(http.get(`/events/${eventId}/ticket-stats`))), [eventId]);
  const earned = (t) => { const r = st.data?.find((x) => x.ticketTypeId === t._id); return r ? r.revenue : t.price * (t.soldQuantity ?? t.totalQuantity - t.availableQuantity); };
  // live: when a booking or cancel changes the numbers, reload this table without a page refresh
  useEffect(() => onSocket('tickets:updated', (p) => { if (p.eventId === eventId) { s.reload(true); st.reload(true); } }), [eventId]); // eslint-disable-line
  const [form, setForm] = useState(null); const [errors, setErrors] = useState({}); const [msg, setMsg] = useState(''); const [del, setDel] = useState(null);
  const open = (t) => { setErrors({}); setMsg(''); setForm(t ? { _id: t._id, name: t.name, price: t.price, totalQuantity: t.totalQuantity, sold: t.soldQuantity } : { name: '', price: '', totalQuantity: '' }); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); const er = validate(form, { name: [rules.required], price: [num(0)], totalQuantity: [num(1)] }); setErrors(er); if (hasErrors(er)) return;
    try { form._id ? await ticketService.update(form._id, form) : await ticketService.create(eventId, form); toast('Ticket type saved'); setForm(null); s.reload(true); st.reload(true); } catch (err) { setMsg(err.message); }
  };
  const remove = async () => { try { const r = await ticketService.remove(del._id); toast(r.deactivated ? 'Ticket deactivated (tickets already sold)' : 'Ticket type deleted'); s.reload(true); st.reload(true); } catch (e) { toast('Failed', 'bad', e.message); } setDel(null); };
  const toggle = async (t) => { try { await ticketService.setActive(t._id, !t.isActive); toast(t.isActive ? 'Ticket switched off' : 'Ticket switched on'); s.reload(true); } catch (e) { toast('Failed', 'bad', e.message); } };
  return (<>
    <BackLink to="/business/events">Back to Events</BackLink>
    <PageHeader title="Manage tickets" subtitle={ev.data ? <>{ev.data.title} &middot; {fmtDate(ev.data.date)} <StatusBadge status={ev.data.status} /></> : ' '} action={<button className="btn" onClick={() => open()}><Plus size={16} /> Add Ticket Type</button>} />
    <div className="card"><DataState state={s} empty={<EmptyState icon={Ticket} title="No ticket types yet" text="Add at least one ticket type before publishing." action={<button className="btn" onClick={() => open()}>Add Ticket Type</button>} />}>{(rows) => (
      <DataTable rows={rows} columns={[
        { label: 'Ticket', render: (t) => <><b>{t.name}</b>{!t.isActive && <> <StatusBadge status="inactive" /></>}</> }, { label: 'Price', render: (t) => <span style={{ whiteSpace: 'nowrap' }}>{fmtMoney(t.price)}</span> },
        { label: 'Total', key: 'totalQuantity' }, { label: 'Sold', render: (t) => t.soldQuantity ?? t.totalQuantity - t.availableQuantity }, { label: 'Available', key: 'availableQuantity' }, { label: 'Earned', render: (t) => <span style={{ whiteSpace: 'nowrap' }}>{fmtMoney(earned(t))}</span> },
        { label: 'Actions', render: (t) => <div className="actions"><button className="btn sm secondary" onClick={() => open({ ...t, soldQuantity: t.soldQuantity ?? t.totalQuantity - t.availableQuantity })}><Pencil size={14} /> Edit Ticket</button><button className="btn sm secondary" onClick={() => toggle(t)}><Power size={14} /> {t.isActive ? 'Switch off' : 'Switch on'}</button><button className="btn sm danger" onClick={() => setDel(t)}><Trash2 size={14} /> Delete / Deactivate</button></div> }]} />)}</DataState></div>
    {form && <Modal title={form._id ? 'Edit ticket type' : 'Add ticket type'} onClose={() => setForm(null)}>
      <form className="stack" onSubmit={save} noValidate>{msg && <Alert type="bad">{msg}</Alert>}
        <FormField label="Ticket name" name="name" value={form.name} onChange={set('name')} error={errors.name} required placeholder="e.g. VIP, General, Early Bird" />
        <div className="form-grid"><FormField label="Price (LKR)" name="price" type="number" min="0" value={form.price} onChange={set('price')} error={errors.price} required /><FormField label="Total quantity" name="totalQuantity" type="number" min="1" value={form.totalQuantity} onChange={set('totalQuantity')} error={errors.totalQuantity} required hint={form.sold ? `${form.sold} already sold - cannot go lower` : undefined} /></div>
        <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn secondary" onClick={() => setForm(null)}>Cancel</button><button className="btn">Save Changes</button></div></form></Modal>}
    <ConfirmDialog open={!!del} title="Delete this ticket type?" message="If tickets were already sold it is deactivated instead of deleted." confirmLabel="Delete / Deactivate" onConfirm={remove} onCancel={() => setDel(null)} />
  </>);
}
