import { useState } from 'react';
import { Trash2, Eye } from 'lucide-react';
import { notificationService } from '../../services';
import useAsync from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog, DataState, DataTable, Modal, PageHeader, StatusBadge } from '../../components/UI';
import { fmtDateTime } from '../../utils/format';

export default function AdminNotifications() {
  const s = useAsync(() => notificationService.adminList(), []); const toast = useToast();
  const [q, setQ] = useState(''); const [type, setType] = useState(''); const [rd, setRd] = useState(''); const [view, setView] = useState(null); const [del, setDel] = useState(null);
  const remove = async () => { try { await notificationService.remove(del._id); toast('Notification deleted'); s.reload(true); } catch (e) { toast('Failed', 'bad', e.message); } setDel(null); };
  return (<><PageHeader title="Notification management" subtitle="Monitor platform notifications and remove obsolete records." />
    <div className="card"><DataState state={s}>{(rows) => {
      const f = rows.filter((n) => (!type || n.type === type) && (!rd || String(n.isRead) === rd) && (n.title + n.message + (n.recipient?.fullName || '')).toLowerCase().includes(q.toLowerCase()));
      return (<><div className="toolbar"><input className="input grow" placeholder="Search..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" /><select className="input" value={type} onChange={(e) => setType(e.target.value)} aria-label="Type"><option value="">All types</option>{['booking', 'event', 'business', 'system'].map((t) => <option key={t}>{t}</option>)}</select><select className="input" value={rd} onChange={(e) => setRd(e.target.value)} aria-label="Read"><option value="">Read & unread</option><option value="true">Read</option><option value="false">Unread</option></select></div>
        <DataTable rows={f} columns={[{ label: 'ID', render: (n) => <code>{n._id.slice(-6)}</code> }, { label: 'Recipient', render: (n) => n.recipient?.fullName }, { label: 'Title', render: (n) => <b>{n.title}</b> }, { label: 'Type', render: (n) => <span className="badge">{n.type}</span> }, { label: 'Date', render: (n) => fmtDateTime(n.createdAt) }, { label: 'Read', render: (n) => <StatusBadge status={n.isRead ? 'active' : 'pending'} /> },
          { label: 'Actions', render: (n) => <div className="actions"><button className="btn sm secondary" onClick={() => setView(n)}><Eye size={14} /> View</button><button className="btn sm danger" onClick={() => setDel(n)}><Trash2 size={14} /> Delete</button></div> }]} /></>);
    }}</DataState></div>
    {view && <Modal title={view.title} onClose={() => setView(null)}><p className="muted">{view.message}</p><p style={{ marginTop: 10 }}><small className="muted">To {view.recipient?.fullName} &middot; {fmtDateTime(view.createdAt)}</small></p></Modal>}
    <ConfirmDialog open={!!del} title="Delete notification?" message="This permanently removes the record." confirmLabel="Delete" onConfirm={remove} onCancel={() => setDel(null)} /></>);
}
