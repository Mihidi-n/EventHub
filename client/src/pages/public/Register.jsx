import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import AuthShell from '../../components/AuthShell';
import { FormField, Alert } from '../../components/UI';
import { useAuth, homeFor } from '../../context/AuthContext';
import { rules, validate, hasErrors } from '../../utils/validate';

// Shared by attendee registration and business registration (mode = 'attendee' | 'business')
export function RegisterForm({ mode }) {
  const { registerAttendee, registerBusiness } = useAuth(); const nav = useNavigate(); const biz = mode === 'business';
  const [f, setF] = useState({ fullName: '', email: '', phone: '', password: '', confirm: '' }); const [errors, setErrors] = useState({}); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setMsg('');
    const er = validate(f, { fullName: [rules.required], email: [rules.required, rules.email], phone: [rules.required, rules.phone], password: [rules.required, rules.password], confirm: [(v, all) => (v === all.password ? '' : 'Passwords do not match')] });
    setErrors(er); if (hasErrors(er)) return; setBusy(true);
    try { const { confirm, ...body } = f; const u = await (biz ? registerBusiness : registerAttendee)(body); nav(biz ? '/business/setup' : homeFor(u.role), { replace: true }); }
    catch (err) { setMsg(err.message); } finally { setBusy(false); }
  };
  return (
    <form className="stack" onSubmit={submit} noValidate>
      {msg && <Alert type="bad">{msg}</Alert>}
      <FormField label={biz ? 'Account holder / contact name' : 'Full name'} name="fullName" value={f.fullName} onChange={set('fullName')} error={errors.fullName} required />
      <FormField label={biz ? 'Business email' : 'Email'} name="email" type="email" value={f.email} onChange={set('email')} error={errors.email} required />
      <FormField label="Phone number" name="phone" type="tel" value={f.phone} onChange={set('phone')} error={errors.phone} required placeholder="07X XXX XXXX" />
      <FormField label="Password" name="password" type="password" value={f.password} onChange={set('password')} error={errors.password} hint="At least 8 characters, with a letter and a number" required autoComplete="new-password" />
      <FormField label="Confirm password" name="confirm" type="password" value={f.confirm} onChange={set('confirm')} error={errors.confirm} required autoComplete="new-password" />
      <button className="btn block" disabled={busy}><UserPlus size={17} /> {busy ? 'Creating...' : biz ? 'Continue to Business Setup' : 'Create Attendee Account'}</button>
    </form>
  );
}

export default function Register() {
  return (<AuthShell title="Create your account" subtitle="Join EventHub to discover events and book tickets." side={{ title: 'Join thousands of event-goers.', text: 'One account. Every event. Instant booking confirmations.' }} image="/images/events/street-food-carnival.svg">
    <RegisterForm mode="attendee" />
    <p className="muted" style={{ fontSize: '.9rem' }}>Already registered? <Link to="/login" style={{ color: 'var(--violet)', fontWeight: 700 }}>Login</Link></p>
    <Alert type="info">Want to host events instead? <Link to="/business/register" style={{ fontWeight: 700, textDecoration: 'underline' }}>Use EventHub for Business</Link> - no attendee account needed.</Alert></AuthShell>);
}
