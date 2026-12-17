import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Eye, Save, Send, Ticket, EyeOff, Ban, Trash2 } from 'lucide-react';
import { eventService, categoryService } from '../../services';
import useAsync from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { Alert, BackLink, ConfirmDialog, DataState, EventImage, FormField, Modal, PageHeader, StatusBadge } from '../../components/UI';
import { hasErrors, rules, validate } from '../../utils/validate';
import { fmtLongDate, fmtTime } from '../../utils/format';

const EMPTY = { title: '', description: '', category: '', date: '', startTime: '18:00', endTime: '22:00', location: '', imageUrl: '/images/categories/music.svg' };
const SAMPLES = ['music', 'tech', 'food', 'sports', 'art', 'business', 'wellness', 'festival'];

// One form for BOTH Create Event and Edit Event (spec: reuse the form component)
export default function EventFormPage() {
  const { eventId } = useParams(); const edit = !!eventId; const nav = useNavigate(); const toast = useToast();
  const cats = useAsync(() => categoryService.list(), []);
  const ev = useAsync(() => (edit ? eventService.get(eventId) : Promise.resolve(null)), [eventId]);
  const [f, setF] = useState(null); const [errors, setErrors] = useState({}); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [preview, setPreview] = useState(false); const [ask, setAsk] = useState(null);

  return (<DataState state={ev}>{(loaded) => {
    const form = f || (loaded ? { title: loaded.title, description: loaded.description, category: loaded.category?._id || '', date: loaded.date, startTime: loaded.startTime, endTime: loaded.endTime, location: loaded.location, imageUrl: loaded.imageUrl } : EMPTY);
    const set = (k) => (e) => setF({ ...form, [k]: e.target.value });
    const check = (publishing) => {
      const er = validate(form, { title: [rules.required], description: [(v) => (v.trim().length >= 20 ? '' : 'Write at least 20 characters')], category: [rules.required], date: [rules.required, (v) => (!edit && v < new Date().toISOString().slice(0, 10) ? 'Date cannot be in the past' : '')], startTime: [rules.required], endTime: [rules.required, (v, a) => (v <= a.startTime ? 'End time must be after start time' : '')], location: [rules.required] });
      setErrors(er); if (hasErrors(er)) { setMsg('Please fix the highlighted fields.'); return false; } setMsg(''); return true;
    };
    const save = async (status) => {
      if (!check(status === 'published')) return; setBusy(true);
      try {
        if (edit) { await eventService.update(eventId, { ...form, ...(status ? { status } : {}) }); toast('Event saved'); } else { await eventService.create({ ...form, status: status || 'draft' }); toast(status === 'published' ? 'Event published!' : 'Draft saved'); }
        nav('/business/events');
      } catch (e) { setMsg(e.message); } finally { setBusy(false); }
    };
    const act = async () => { try { if (ask === 'delete') { await eventService.remove(eventId); toast('Event removed'); } else { await eventService.setStatus(eventId, ask === 'cancel' ? 'cancelled' : 'unpublished'); toast('Event updated'); } nav('/business/events'); } catch (e) { toast('Action failed', 'bad', e.message); setAsk(null); } };
    const cat = (cats.data || []).find((c) => c._id === form.category);
    return (<div className="stack" style={{ maxWidth: 900 }}>
      <BackLink to="/business/events">Back to Events</BackLink>
      <PageHeader title={edit ? 'Edit event' : 'Create event'} subtitle={edit ? <>Current status: <StatusBadge status={loaded.status} /></> : 'Save as a draft or publish when your business is approved.'} action={edit && <Link to={`/business/events/${eventId}/tickets`} className="btn secondary"><Ticket size={16} /> Manage Tickets</Link>} />
      {msg && <Alert type="bad">{msg}</Alert>}
      <form className="card pad stack" noValidate onSubmit={(e) => e.preventDefault()}>
        <div className="form-grid">
          <div className="full"><FormField label="Event name" name="title" value={form.title} onChange={set('title')} error={errors.title} required /></div>
          <div className="full"><FormField label="Description" name="description" as="textarea" value={form.description} onChange={set('description')} error={errors.description} required style={{ minHeight: 150 }} /></div>
          <FormField label="Category" name="category" as="select" value={form.category} onChange={set('category')} error={errors.category} required><option value="">Select a category</option>{(cats.data || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</FormField>
          <FormField label="Date" name="date" type="date" value={form.date} onChange={set('date')} error={errors.date} required />
          <FormField label="Start time" name="startTime" type="time" value={form.startTime} onChange={set('startTime')} error={errors.startTime} required />
          <FormField label="End time" name="endTime" type="time" value={form.endTime} onChange={set('endTime')} error={errors.endTime} required />
          <div className="full"><FormField label="Location" name="location" value={form.location} onChange={set('location')} error={errors.location} required placeholder="Venue, City" /></div>
          <div className="full stack" style={{ gap: 10 }}><FormField label="Image URL" name="imageUrl" value={form.imageUrl} onChange={set('imageUrl')} hint="Paste an image link, or pick a sample below. (File upload can be added later.)" />
            <div className="row wrap">{SAMPLES.map((s) => <button type="button" key={s} onClick={() => setF({ ...form, imageUrl: `/images/categories/${s}.svg` })} style={{ border: form.imageUrl.includes(`/${s}.svg`) ? '3px solid var(--indigo)' : '3px solid transparent', borderRadius: 12, padding: 0, background: 'none', overflow: 'hidden', width: 84, height: 58 }}><img src={`/images/categories/${s}.svg`} alt={s} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></button>)}</div></div>
        </div>
        <div className="row wrap" style={{ borderTop: '1px solid var(--line)', paddingTop: 18 }}>
          {!edit && <><button className="btn secondary" disabled={busy} onClick={() => save('draft')}><Save size={16} /> Save as Draft</button><button className="btn" disabled={busy} onClick={() => save('published')}><Send size={16} /> Publish Event</button></>}
          {edit && <><button className="btn" disabled={busy} onClick={() => save()}><Save size={16} /> Save Changes</button>
            {['draft', 'unpublished'].includes(loaded.status) && <button className="btn secondary" disabled={busy} onClick={() => save('published')}><Send size={16} /> Publish</button>}
            {loaded.status === 'published' && <button className="btn secondary" onClick={() => setAsk('unpublish')}><EyeOff size={16} /> Unpublish</button>}
            {!['cancelled', 'completed'].includes(loaded.status) && <button className="btn danger" onClick={() => setAsk('cancel')}><Ban size={16} /> Cancel Event</button>}
            <button className="btn danger" onClick={() => setAsk('delete')}><Trash2 size={16} /> Delete / Archive</button></>}
          <button className="btn ghost" onClick={() => { if (check()) setPreview(true); }}><Eye size={16} /> Preview</button>
          <Link to="/business/events" className="btn ghost">Cancel</Link>
        </div>
      </form>
      {preview && (<Modal title="Event preview" subtitle="This is roughly how attendees will see your event." onClose={() => setPreview(false)}>
        <div className="card" style={{ overflow: 'hidden' }}><div style={{ aspectRatio: '16/8' }}><EventImage src={form.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>
          <div className="pad stack" style={{ padding: 20, gap: 8 }}><span className="badge" style={{ width: 'fit-content' }}>{cat?.name}</span><h2>{form.title}</h2><div className="meta">{fmtLongDate(form.date)} &middot; {fmtTime(form.startTime)} - {fmtTime(form.endTime)}</div><div className="meta">{form.location}</div><p className="muted" style={{ whiteSpace: 'pre-line' }}>{form.description}</p></div></div></Modal>)}
      <ConfirmDialog open={!!ask} title={{ cancel: 'Cancel this event?', unpublish: 'Unpublish this event?', delete: 'Delete / archive this event?' }[ask]} message={ask === 'cancel' ? 'Attendees with bookings will be notified.' : ask === 'unpublish' ? 'The event will be hidden from the public site.' : 'Events with bookings are archived; others are deleted permanently.'} confirmLabel="Confirm" danger={ask !== 'unpublish'} onConfirm={act} onCancel={() => setAsk(null)} />
    </div>);
  }}</DataState>);
}
