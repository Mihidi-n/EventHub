import { useState } from 'react';
import { Plus, Pencil, Trash2, Power } from 'lucide-react';
import { categoryService } from '../../services';
import useAsync from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { Alert, CatIcon, ConfirmDialog, DataState, DataTable, FormField, Modal, PageHeader, StatusBadge } from '../../components/UI';
import { hasErrors, rules, validate } from '../../utils/validate';

export default function AdminCategories() {
  const s = useAsync(() => categoryService.list({ all: true }), []); const toast = useToast();
  const [q, setQ] = useState(''); const [act, setAct] = useState(''); const [form, setForm] = useState(null); const [errors, setErrors] = useState({}); const [msg, setMsg] = useState(''); const [del, setDel] = useState(null);
  const save = async (e) => { e.preventDefault(); const er = validate(form, { name: [rules.required] }); setErrors(er); if (hasErrors(er)) return;
    try { form._id ? await categoryService.update(form._id, form) : await categoryService.create(form); toast('Category saved'); setForm(null); s.reload(true); } catch (err) { setMsg(err.message); } };
  const toggle = async (c) => { try { await categoryService.setActive(c._id, !c.isActive); toast(c.isActive ? 'Category deactivated' : 'Category reactivated'); s.reload(true); } catch (e) { toast('Failed', 'bad', e.message); } };
  const remove = async () => { try { await categoryService.remove(del._id); toast('Category deleted'); s.reload(true); } catch (e) { toast('Cannot delete', 'bad', e.message); } setDel(null); };
  return (<><PageHeader title="Category management" subtitle="Categories organise and filter events." action={<button className="btn" onClick={() => { setForm({ name: '', description: '' }); setErrors({}); setMsg(''); }}><Plus size={16} /> Add Category</button>} />
    <div className="card"><DataState state={s}>{(rows) => {
      const f = rows.filter((c) => (!act || String(c.isActive) === act) && c.name.toLowerCase().includes(q.toLowerCase()));
      return (<><div className="toolbar"><input className="input grow" placeholder="Search categories..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" /><select className="input" value={act} onChange={(e) => setAct(e.target.value)} aria-label="Active filter"><option value="">All</option><option value="true">Active</option><option value="false">Inactive</option></select></div>
        <DataTable rows={f} columns={[{ label: 'Category', render: (c) => <div className="row"><span className="cat-ico"><CatIcon slug={c.slug} /></span><b>{c.name}</b></div> }, { label: 'Description', key: 'description' }, { label: 'Events', key: 'eventCount' }, { label: 'Status', render: (c) => <StatusBadge status={c.isActive ? 'active' : 'inactive'} /> },
          { label: 'Actions', render: (c) => (<div className="actions"><button className="btn sm secondary" onClick={() => { setForm({ ...c }); setErrors({}); setMsg(''); }}><Pencil size={14} /> Edit</button><button className="btn sm secondary" onClick={() => toggle(c)}><Power size={14} /> {c.isActive ? 'Deactivate' : 'Reactivate'}</button>{!c.eventCount && <button className="btn sm danger" onClick={() => setDel(c)}><Trash2 size={14} /> Delete</button>}</div>) }]} /></>);
    }}</DataState></div>
    {form && <Modal title={form._id ? 'Edit category' : 'Add category'} onClose={() => setForm(null)}><form className="stack" onSubmit={save} noValidate>{msg && <Alert type="bad">{msg}</Alert>}<FormField label="Name" name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} required /><FormField label="Description" name="description" as="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /><div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn secondary" onClick={() => setForm(null)}>Cancel</button><button className="btn">Save Changes</button></div></form></Modal>}
    <ConfirmDialog open={!!del} title="Delete this category?" message="Only unused categories can be deleted." confirmLabel="Delete" onConfirm={remove} onCancel={() => setDel(null)} /></>);
}
