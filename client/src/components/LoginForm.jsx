import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth, homeFor } from '../context/AuthContext';
import { FormField, Alert } from './UI';
import { rules, validate, hasErrors } from '../utils/validate';
import { USE_MOCK } from '../config';

const DEMO = { attendee: ['attendee@demo.com', 'Demo@123'], business: ['business@demo.com', 'Demo@123'], admin: ['admin@eventhub.lk', 'Admin@123'] };

// portal: 'attendee' | 'business' | 'admin'
export default function LoginForm({ portal, links }) {
  const { login } = useAuth(); const nav = useNavigate(); const loc = useLocation();
  const [f, setF] = useState({ email: '', password: '' }); const [errors, setErrors] = useState({}); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setMsg('');
    const er = validate(f, { email: [rules.required, rules.email], password: [rules.required] }); setErrors(er); if (hasErrors(er)) return;
    setBusy(true);
    try {
      const u = await login(f.email.trim(), f.password, portal); const from = loc.state?.from;
      nav(u.role === 'attendee' && from && from.startsWith('/events') ? from : homeFor(u.role), { replace: true });
    }
    catch (err) { setMsg(err.message); } finally { setBusy(false); }
  };
  return (
    <form className="stack" onSubmit={submit} noValidate>
      {msg && <Alert type="bad">{msg}</Alert>}
      <FormField label="Email" name="email" type="email" value={f.email} onChange={set('email')} error={errors.email} autoComplete="email" placeholder="you@example.com" />
      <FormField label="Password" name="password" type="password" value={f.password} onChange={set('password')} error={errors.password} autoComplete="current-password" placeholder="Your password" />
      <button className="btn block" disabled={busy}><LogIn size={17} /> {busy ? 'Signing in...' : portal === 'business' ? 'Business Login' : 'Login'}</button>
      {USE_MOCK && <div className="demo-box">Demo mode: <button type="button" onClick={() => setF({ email: DEMO[portal][0], password: DEMO[portal][1] })}>fill demo {portal} login</button></div>}
      <div className="row between wrap" style={{ fontSize: '.9rem' }}>{links}</div>
    </form>
  );
}
