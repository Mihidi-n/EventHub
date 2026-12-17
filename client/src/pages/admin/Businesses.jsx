import { useState } from 'react';
import { Check, Eye, X, Building2 } from 'lucide-react';
import { businessService } from '../../services';
import useAsync from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog, DataState, DataTable, EmptyState, Modal, PageHeader, StatusBadge, Tabs } from '../../components/UI';
import { fmtDate } from '../../utils/format';

export default function AdminBusinesses() {
  const s = useAsync(() => businessService.adminList(), []); const toast = useToast();
  const [tab, setTab] = useState('pending'); const [q, setQ] = useState(''); const [view, setView] = useState(null); const [rej, setRej] = useState(null); const [reason, setReason] = useState('');
  const act = async (fn, msg) => { try { await fn(); toast(msg); s.reload(true); } catch (e) { toast('Failed', 'bad', e.message); } };
  return (<><PageHeader title="Business approval" subtitle="Review and approve or reject business organiser profiles." />
    <Tabs value={tab} onChange={setTab} options={['pending', 'approved', 'rejected', 'all'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} />
    <div className="card"><div className="toolbar"><input className="input grow" placeholder="Search business or owner..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search businesses" /></div>
      <DataState state={s}>{(rows) => {
        const f = rows.filter((b) => (tab === 'all' || b.status === tab) && (b.name + (b.owner?.fullName || '') + b.contactEmail).toLowerCase().includes(q.toLowerCase()));
        return <DataTable rows={f} empty={<EmptyState icon={Building2} title={`No ${tab === 'all' ? '' : tab} businesses`} />} columns={[
          { label: 'Business', render: (b) => <b>{b.name}</b> }, { label: 'Owner', render: (b) => b.owner?.fullName }, { label: 'Email', key: 'contactEmail' }, { label: 'Phone', key: 'contactNumber' },
          { label: 'Submitted', render: (b) => fmtDate(b.submittedAt?.slice(0, 10)) }, { label: 'Status', render: (b) => <StatusBadge status={b.status} /> },
          { label: 'Actions', render: (b) => (<div className="actions"><button className="btn sm secondary" onClick={() => setView(b)}><Eye size={14} /> View Details</button>
            {b.status !== 'approved' && <button className="btn sm" onClick={() => act(() => businessService.approve(b._id), 'Business approved')}><Check size={14} /> Approve</button>}
            {b.status !== 'rejected' && <button className="btn sm danger" onClick={() => { setRej(b); setReason(''); }}><X size={14} /> Reject</button>}</div>) }]} />;
      }}</DataState></div>
    {view && <Modal title={view.name} subtitle={<StatusBadge status={view.status} />} onClose={() => setView(null)}><p className="muted" style={{ marginBottom: 12 }}>{view.description}</p><table className="tbl"><tbody>{[['Owner', view.owner?.fullName], ['Email', view.contactEmail], ['Phone', view.contactNumber], ['Address', view.address], ['Submitted', fmtDate(view.submittedAt?.slice(0, 10))], ...(view.rejectionReason ? [['Rejection reason', view.rejectionReason]] : [])].map(([k, v]) => <tr key={k}><td className="muted">{k}</td><td><b>{v}</b></td></tr>)}</tbody></table></Modal>}
    <ConfirmDialog open={!!rej} title="Reject this business?" message={rej && `${rej.name} will be told why it was rejected and can resubmit.`} confirmLabel="Reject" onConfirm={async () => { await act(() => businessService.reject(rej._id, reason), 'Business rejected'); setRej(null); }} onCancel={() => setRej(null)}>
      <textarea className="input" style={{ marginTop: 14, minHeight: 90 }} placeholder="Reason for rejection (shown to the organiser)" value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Rejection reason" /></ConfirmDialog></>);
}
