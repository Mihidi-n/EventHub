import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Plus, Eye, Pencil, Ticket, Send, EyeOff, Ban, Trash2 } from 'lucide-react';
import { eventService, categoryService } from '../../services';
import useAsync from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog, DataState, DataTable, EmptyState, PageHeader, StatusBadge, Tabs } from '../../components/UI';
import { fmtDate, fmtTime } from '../../utils/format';

const ACTIONS = { publish: { title: 'Publish this event?', msg: 'It will become visible to everyone on EventHub.', label: 'Publish', danger: false }, unpublish: { title: 'Unpublish this event?', msg: 'It will be hidden from public discovery. Existing bookings stay valid.', label: 'Unpublish', danger: false },
  cancel: { title: 'Cancel this event?', msg: 'Attendees with bookings will be notified. This cannot be reversed.', label: 'Cancel Event', danger: true }, delete: { title: 'Delete / archive this event?', msg: 'Events with bookings are archived (unpublished); events with none are removed permanently.', label: 'Delete', danger: true } };

export default function MyEvents() {
  const s = useAsync(() => eventService.mine(), []); const cats = useAsync(() => categoryService.list(), []); const toast = useToast();
  const [status, setStatus] = useState('all'); const [cat, setCat] = useState(''); const [q, setQ] = useState(''); const [pending, setPending] = useState(null);
  const confirm = async () => {
    const { type, e } = pending;
    try {
      if (type === 'delete') { const r = await eventService.remove(e._id); toast(r.archived ? 'Event archived (has bookings)' : 'Event deleted'); }
      else { await eventService.setStatus(e._id, { publish: 'published', unpublish: 'unpublished', cancel: 'cancelled' }[type]); toast('Event updated'); }
      s.reload(true);
    } catch (err) { toast('Action failed', 'bad', err.message); } setPending(null);
  };
  return (<>
    <PageHeader title="My Events" subtitle="Create and manage your events." action={<Link to="/business/events/create" className="btn"><Plus size={16} /> Create Event</Link>} />
    <Tabs value={status} onChange={setStatus} options={['all', 'draft', 'published', 'unpublished', 'cancelled', 'completed'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} />
    <div className="card"><div className="toolbar"><input className="input grow" placeholder="Search events..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search events" />
      <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category"><option value="">All categories</option>{(cats.data || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>
      <DataState state={s} empty={<EmptyState icon={CalendarDays} title="No events yet" text="Create your first event to start selling tickets." action={<Link to="/business/events/create" className="btn">Create Event</Link>} />}>{(rows) => {
        const f = rows.filter((e) => (status === 'all' || e.status === status) && (!cat || e.category?._id === cat) && e.title.toLowerCase().includes(q.toLowerCase()));
        return <DataTable rows={f} pageSize={6} columns={[
          { label: 'Event', render: (e) => <div className="cell-event"><img src={e.imageUrl} alt="" /><b>{e.title}</b></div> }, { label: 'Category', render: (e) => e.category?.name },
          { label: 'Date & time', render: (e) => <>{fmtDate(e.date)}<div className="muted" style={{ fontSize: '.8rem' }}>{fmtTime(e.startTime)}</div></> }, { label: 'Location', key: 'location' },
          { label: 'Status', render: (e) => <StatusBadge status={e.status} /> }, { label: 'Sold', key: 'ticketsSold' }, { label: 'Available', key: 'ticketsAvailable' },
          { label: 'Actions', render: (e) => (<div className="actions" style={{ minWidth: 200 }}>
            <Link to={`/events/${e._id}`} className="btn sm secondary" title="View"><Eye size={14} /></Link><Link to={`/business/events/${e._id}/edit`} className="btn sm secondary" title="Edit"><Pencil size={14} /></Link><Link to={`/business/events/${e._id}/tickets`} className="btn sm secondary" title="Manage tickets"><Ticket size={14} /></Link>
            {['draft', 'unpublished'].includes(e.status) && <button className="btn sm" onClick={() => setPending({ type: 'publish', e })} title="Publish"><Send size={14} /></button>}
            {e.status === 'published' && <button className="btn sm secondary" onClick={() => setPending({ type: 'unpublish', e })} title="Unpublish"><EyeOff size={14} /></button>}
            {['draft', 'published', 'unpublished'].includes(e.status) && <button className="btn sm danger" onClick={() => setPending({ type: 'cancel', e })} title="Cancel event"><Ban size={14} /></button>}
            <button className="btn sm danger" onClick={() => setPending({ type: 'delete', e })} title="Delete / archive"><Trash2 size={14} /></button></div>) }]} />;
      }}</DataState></div>
    {pending && <ConfirmDialog open title={ACTIONS[pending.type].title} message={`${pending.e.title}: ${ACTIONS[pending.type].msg}`} confirmLabel={ACTIONS[pending.type].label} danger={ACTIONS[pending.type].danger} onConfirm={confirm} onCancel={() => setPending(null)} />}
  </>);
}
