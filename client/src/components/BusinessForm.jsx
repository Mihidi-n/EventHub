import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Save, Send, Pencil, X, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { businessService } from '../services';
import useAsync from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { Alert, DataState, FormField, PageHeader, StatusBadge } from './UI';
import { rules, validate, hasErrors } from '../utils/validate';

const EMPTY = { name: '', description: '', contactEmail: '', contactNumber: '', address: '', logoUrl: '' };

// mode="setup"   -> first-time profile after business sign-up ("Submit for Approval")
// mode="profile" -> existing organiser views/edits profile ("Save Changes")
export default function BusinessForm({ mode }) {
  const s = useAsync(() => businessService.getMine(), []); const toast = useToast(); const nav = useNavigate();
  const [f, setF] = useState(null); const [edit, setEdit] = useState(mode === 'setup'); const [errors, setErrors] = useState({}); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const setup = mode === 'setup';

  return (<DataState state={s}>{(biz) => {
    const form = f || (biz ? { name: biz.name, description: biz.description, contactEmail: biz.contactEmail, contactNumber: biz.contactNumber, address: biz.address, logoUrl: biz.logoUrl || '' } : EMPTY);
    const set = (k) => (e) => setF({ ...form, [k]: e.target.value });
    const submitted = setup && biz && biz.status === 'pending' && !edit;
    const save = async (e, submit) => {
      e.preventDefault(); const er = validate(form, { name: [rules.required], description: [(v) => (String(v).trim().length >= 20 ? '' : 'Describe your business (at least 20 characters)')], contactEmail: [rules.required, rules.email], contactNumber: [rules.required, rules.phone], address: [rules.required] });
      setErrors(er); if (hasErrors(er)) return; setBusy(true); setMsg('');
      try { await businessService.saveMine({ ...form, submit }); toast(submit ? 'Submitted for approval' : 'Changes saved'); setEdit(false); setF(null); await s.reload(true); if (setup && submit) setEdit(false); }
      catch (err) { setMsg(err.message); } finally { setBusy(false); }
    };
    const status = biz?.status;
    return (<div className="stack" style={{ maxWidth: 820 }}>
      <PageHeader title={setup ? 'Business profile setup' : 'Business profile'} subtitle={setup ? 'Tell us about your business. An administrator reviews it before you can publish events.' : 'View and update your business information.'} />
      {status === 'pending' && <Alert type="warn"><Clock size={18} style={{ flex: 'none' }} /><div><b>Pending approval.</b> Your profile was submitted and is waiting for an administrator. You can create draft events while you wait.</div></Alert>}
      {status === 'approved' && <Alert type="ok"><CheckCircle2 size={18} style={{ flex: 'none' }} /><div><b>Approved.</b> You can create and publish events.</div></Alert>}
      {status === 'rejected' && <Alert type="bad"><XCircle size={18} style={{ flex: 'none' }} /><div><b>Rejected.</b> {biz.rejectionReason || 'No reason provided.'} Update your details and resubmit.</div></Alert>}
      {setup && !biz && <Alert type="info">Approval is required before you can publish events. You can still explore your dashboard in the meantime.</Alert>}

      {submitted ? (<div className="card pad stack"><h3>What happens next?</h3><ol className="muted" style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}><li>An administrator reviews your business profile.</li><li>You'll get a notification when it's approved or rejected.</li><li>Once approved, create events, add ticket types and publish.</li></ol>
        <div className="row wrap"><Link to="/business/dashboard" className="btn">Back to Business Dashboard</Link><button className="btn secondary" onClick={() => setEdit(true)}><Pencil size={15} /> Edit details</button></div></div>) : (
      <form className="card pad stack" onSubmit={(e) => save(e, setup || status === 'rejected')} noValidate>
        <div className="row between"><div className="row"><h3>{form.name || 'Your business'}</h3>{status && <StatusBadge status={status} />}</div>{!edit && <button type="button" className="btn sm secondary" onClick={() => setEdit(true)}><Pencil size={14} /> Edit Profile</button>}</div>
        {msg && <Alert type="bad">{msg}</Alert>}
        <div className="form-grid">
          <div className="full"><FormField label="Business name" name="name" value={form.name} onChange={set('name')} disabled={!edit} error={errors.name} required /></div>
          <div className="full"><FormField label="Description" name="description" as="textarea" value={form.description} onChange={set('description')} disabled={!edit} error={errors.description} required hint="What kind of events do you host?" /></div>
          <FormField label="Contact email" name="contactEmail" type="email" value={form.contactEmail} onChange={set('contactEmail')} disabled={!edit} error={errors.contactEmail} required />
          <FormField label="Contact number" name="contactNumber" value={form.contactNumber} onChange={set('contactNumber')} disabled={!edit} error={errors.contactNumber} required />
          <div className="full"><FormField label="Logo URL (optional)" name="logoUrl" value={form.logoUrl} onChange={set('logoUrl')} disabled={!edit} hint="Shown on your event pages as 'Organised by'. Use a link or a path like /images/logos/my-logo.png" /></div>
          <div className="full"><FormField label="Address" name="address" value={form.address} onChange={set('address')} disabled={!edit} error={errors.address} required /></div>
        </div>
        {edit && <div className="row wrap">
          {setup ? <button className="btn" disabled={busy}><Send size={16} /> {busy ? 'Submitting...' : 'Submit for Approval'}</button>
            : <button className="btn" disabled={busy}><Save size={16} /> {busy ? 'Saving...' : status === 'rejected' ? 'Save & Resubmit' : 'Save Changes'}</button>}
          {!setup && <button type="button" className="btn secondary" onClick={() => { setF(null); setErrors({}); setEdit(false); }}><X size={16} /> Cancel</button>}
          {setup && <Link to="/business/dashboard" className="btn ghost">Skip for now</Link>}
        </div>}
      </form>)}
      {!setup && <button className="btn ghost" style={{ alignSelf: 'flex-start' }} onClick={() => nav('/business/dashboard')}>&larr; Back to Business Dashboard</button>}
    </div>);
  }}</DataState>);
}
