import { useState } from 'react';
import { Pencil, UserX, UserCheck, Eye } from 'lucide-react';
import { userService } from '../../services';
import useAsync from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog, DataState, DataTable, FormField, Modal, PageHeader, StatusBadge } from '../../components/UI';
import { fmtDate } from '../../utils/format';

export default function AdminUsers() {
  const s = useAsync(() => userService.adminList(), []); const toast = useToast();
  const [q, setQ] = useState(''); const [role, setRole] = useState(''); const [st, setSt] = useState(''); const [view, setView] = useState(null); const [edit, setEdit] = useState(null); const [ask, setAsk] = useState(null);
  const toggle = async () => { try { await userService.adminSetStatus(ask._id, ask.status === 'active' ? 'inactive' : 'active'); toast('User updated'); s.reload(true); } catch (e) { toast('Failed', 'bad', e.message); } setAsk(null); };
  const save = async (e) => { e.preventDefault(); try { await userService.adminUpdate(edit._id, edit); toast('User updated'); setEdit(null); s.reload(true); } catch (err) { toast('Failed', 'bad', err.message); } };
  return (<><PageHeader title="User management" subtitle="View and manage registered accounts." />
    <div className="card"><DataState state={s}>{(rows) => {
      const f = rows.filter((u) => (!role || u.role === role) && (!st || u.status === st) && (u.fullName + u.email + u._id).toLowerCase().includes(q.toLowerCase()));
      return (<><div className="toolbar"><input className="input grow" placeholder="Search name, email..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
        <select className="input" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role"><option value="">All roles</option><option value="attendee">Attendee</option><option value="organiser">Organiser</option><option value="admin">Admin</option></select>
        <select className="input" value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
        <DataTable rows={f} columns={[{ label: 'ID', render: (u) => <code>{u._id.slice(-6)}</code> }, { label: 'Name', render: (u) => <b>{u.fullName}</b> }, { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' }, { label: 'Role', render: (u) => <span className="badge">{u.role}</span> },
          { label: 'Status', render: (u) => <StatusBadge status={u.status} /> }, { label: 'Registered', render: (u) => fmtDate(u.createdAt.slice(0, 10)) },
          { label: 'Actions', render: (u) => (<div className="actions"><button className="btn sm secondary" onClick={() => setView(u)}><Eye size={14} /> View User</button><button className="btn sm secondary" onClick={() => setEdit({ ...u })}><Pencil size={14} /></button>
            {u.role !== 'admin' && (u.status === 'active' ? <button className="btn sm danger" onClick={() => setAsk(u)}><UserX size={14} /> Deactivate</button> : <button className="btn sm" onClick={() => setAsk(u)}><UserCheck size={14} /> Reactivate</button>)}</div>) }]} /></>);
    }}</DataState></div>
    {view && <Modal title={view.fullName} onClose={() => setView(null)}><table className="tbl"><tbody>{[['Email', view.email], ['Phone', view.phone], ['Role', view.role], ['Registered', fmtDate(view.createdAt.slice(0, 10))]].map(([k, v]) => <tr key={k}><td className="muted">{k}</td><td><b>{v}</b></td></tr>)}<tr><td className="muted">Status</td><td><StatusBadge status={view.status} /></td></tr></tbody></table></Modal>}
    {edit && <Modal title="Edit user" subtitle="Only name and phone can be changed." onClose={() => setEdit(null)}><form className="stack" onSubmit={save}><FormField label="Full name" name="fullName" value={edit.fullName} onChange={(e) => setEdit({ ...edit, fullName: e.target.value })} required /><FormField label="Phone" name="phone" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} required /><div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn secondary" onClick={() => setEdit(null)}>Cancel</button><button className="btn">Save Changes</button></div></form></Modal>}
    <ConfirmDialog open={!!ask} danger={ask?.status === 'active'} title={ask?.status === 'active' ? 'Deactivate this user?' : 'Reactivate this user?'} message={ask && (ask.status === 'active' ? `${ask.fullName} will no longer be able to log in.` : `${ask.fullName} will be able to log in again.`)} confirmLabel={ask?.status === 'active' ? 'Deactivate' : 'Reactivate'} onConfirm={toggle} onCancel={() => setAsk(null)} /></>);
}
