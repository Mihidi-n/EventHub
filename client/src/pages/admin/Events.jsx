import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Ban, Archive, Star, TrendingUp } from 'lucide-react';
import { eventService, categoryService } from '../../services';
import useAsync from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog, DataState, DataTable, PageHeader, StatusBadge } from '../../components/UI';
import { fmtDate } from '../../utils/format';

export default function AdminEvents() {
  const s = useAsync(() => eventService.adminList(), []); const cats = useAsync(() => categoryService.list({ all: true }), []); const toast = useToast();
  const [q, setQ] = useState(''); const [st, setSt] = useState(''); const [cat, setCat] = useState(''); const [date, setDate] = useState(''); const [ask, setAsk] = useState(null);
  const run = async () => { try { await eventService.setStatus(ask.e._id, ask.type === 'cancel' ? 'cancelled' : 'unpublished'); toast('Event updated'); s.reload(true); } catch (e) { toast('Failed', 'bad', e.message); } setAsk(null); };
  const toggleFlag = async (event, flag) => {
  try {
    await eventService.setFlags(event._id, {
      [flag]: !event[flag]
    });
    toast('Event updated');
    s.reload(true);
  } catch (e) {
    toast('Failed', 'bad', e.message);
  }
};
 
  return (<><PageHeader title="Event management" subtitle="Monitor and moderate events across the platform." />
    <div className="card"><DataState state={s}>{(rows) => {
      const f = rows.filter((e) => (!st || e.status === st) && (!cat || e.category?._id === cat) && (!date || e.date >= date) && (e.title + e.business?.name).toLowerCase().includes(q.toLowerCase()));
      return (<><div className="toolbar"><input className="input grow" placeholder="Search event or organiser..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search events" />
        <select className="input" value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status"><option value="">All statuses</option>{['draft', 'published', 'unpublished', 'cancelled', 'completed'].map((x) => <option key={x}>{x}</option>)}</select>
        <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="">All categories</option>{(cats.data || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
        <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="From date" /></div>
        <DataTable rows={f} columns={[{ label: 'Event', render: (e) => <div className="cell-event"><img src={e.imageUrl} alt="" /><b>{e.title}</b></div> }, { label: 'Organiser', render: (e) => e.business?.name }, { label: 'Category', render: (e) => e.category?.name },
          { label: 'Date', render: (e) => fmtDate(e.date) }, { label: 'Location', key: 'location' }, { label: 'Status', render: (e) => <StatusBadge status={e.status} /> }, { label: 'Created', render: (e) => fmtDate(e.createdAt.slice(0, 10)) },
          { label: 'Featured', render: (e) => (
  <button className="btn sm secondary" onClick={() => toggleFlag(e, 'featured')}>
    <Star size={14} /> {e.featured ? 'Remove Featured' : 'Mark Featured'}
  </button>
) },
{ label: 'Popular', render: (e) => (
  <button className="btn sm secondary" onClick={() => toggleFlag(e, 'popular')}>
    <TrendingUp size={14} /> {e.popular ? 'Remove Popular' : 'Mark Popular'}
  </button>
) },
         { label: 'Actions', render: (e) => (<div className="actions"><Link className="btn sm secondary" to={`/events/${e._id}`}><Eye size={14} /> View Event</Link>
            {e.status === 'published' && <button className="btn sm secondary" onClick={() => setAsk({ type: 'archive', e })}><Archive size={14} /> Remove</button>}
            {['published', 'unpublished', 'draft'].includes(e.status) && <button className="btn sm danger" onClick={() => setAsk({ type: 'cancel', e })}><Ban size={14} /> Cancel Event</button>}</div>) }]} /></>);
    }}</DataState></div>
    <ConfirmDialog open={!!ask} title={ask?.type === 'cancel' ? 'Cancel this event?' : 'Remove from public site?'} message={ask && (ask.type === 'cancel' ? `${ask.e.title} will be cancelled and attendees notified.` : `${ask.e.title} will be unpublished (archived), not deleted.`)} confirmLabel="Confirm" onConfirm={run} onCancel={() => setAsk(null)} /></>);
}
