import { useState } from 'react';
import { Pencil, Save, X, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services';
import { useToast } from '../context/ToastContext';
import { Alert, FormField, PageHeader } from './UI';
import { rules, validate, hasErrors } from '../utils/validate';
import { initials, fmtDate } from '../utils/format';

// "My Profile" - used by attendee (and can be reused for organiser account details)
export default function ProfileForm() {
  const { user, updateUser, logout } = useAuth(); const toast = useToast();
  const [edit, setEdit] = useState(false); const [f, setF] = useState(user); const [errors, setErrors] = useState({}); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); const er = validate(f, { fullName: [rules.required], email: [rules.required, rules.email], phone: [rules.required, rules.phone] }); setErrors(er); if (hasErrors(er)) return;
    setBusy(true); setMsg('');
    try { updateUser(await userService.updateMe({ fullName: f.fullName, email: f.email, phone: f.phone })); toast('Profile updated'); setEdit(false); } catch (err) { setMsg(err.message); } finally { setBusy(false); }
  };
  const cancel = () => { setF(user); setErrors({}); setMsg(''); setEdit(false); };
  return (<div className="stack" style={{ maxWidth: 760 }}>
    <PageHeader title="My Profile" subtitle="Manage your account information." action={<button className="btn secondary" onClick={logout}><LogOut size={16} /> Logout</button>} />
    <div className="card pad row" style={{ gap: 18 }}><span className="avatar" style={{ width: 72, height: 72, fontSize: '1.5rem' }}>{initials(user.fullName)}</span><div><h2>{user.fullName}</h2><span className="muted">{user.email}</span><div className="row" style={{ marginTop: 6 }}><span className="badge">{user.role}</span><span className="muted" style={{ fontSize: '.82rem' }}>Member since {fmtDate(user.createdAt?.slice(0, 10))}</span></div></div></div>
    <form className="card pad stack" onSubmit={save} noValidate>
      <div className="row between"><h3>Account details</h3>{!edit && <button type="button" className="btn sm secondary" onClick={() => setEdit(true)}><Pencil size={14} /> Edit Profile</button>}</div>
      {msg && <Alert type="bad">{msg}</Alert>}
      <div className="form-grid">
        <FormField label="Full name" name="fullName" value={f.fullName} onChange={set('fullName')} disabled={!edit} error={errors.fullName} />
        <FormField label="Email" name="email" value={f.email} onChange={set('email')} disabled={!edit} error={errors.email} />
        <FormField label="Phone" name="phone" value={f.phone} onChange={set('phone')} disabled={!edit} error={errors.phone} />
        <FormField label="Account role" name="role" value={user.role} disabled readOnly />
      </div>
      {edit && <div className="row"><button className="btn" disabled={busy}><Save size={16} /> {busy ? 'Saving...' : 'Save Changes'}</button><button type="button" className="btn secondary" onClick={cancel}><X size={16} /> Cancel Editing</button></div>}
    </form></div>);
}
