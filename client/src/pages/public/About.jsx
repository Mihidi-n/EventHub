import { useState } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import { FormField, Alert } from '../../components/UI';
import { rules, validate, hasErrors } from '../../utils/validate';

export default function About() {
  const [f, setF] = useState({ name: '', email: '', message: '' }); const [errors, setErrors] = useState({}); const [sent, setSent] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => { e.preventDefault(); const er = validate(f, { name: [rules.required], email: [rules.required, rules.email], message: [rules.required] }); setErrors(er); if (!hasErrors(er)) { setSent(true); setF({ name: '', email: '', message: '' }); } };
  return (<>
    <section className="page-hero"><div className="container"><h1>About EventHub</h1><p>We connect people with the events they love and give organisers the tools to host them.</p></div></section>
    <section className="section"><div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 40, alignItems: 'center' }}>
      <img src="/images/about.svg" alt="Festival crowd under fireworks" style={{ borderRadius: 24, boxShadow: 'var(--shadow)' }} />
      <div className="stack"><div className="eyebrow">Our story</div><h2>One platform for discovery and booking</h2>
        <p className="muted">EventHub started as a simple idea: finding and booking events should be easy, and hosting them should not require a technical team. Attendees browse and book in minutes, and approved business organisers publish events, manage tickets and watch bookings arrive in real time.</p>
        <p className="muted">This site is a student full-stack project built with React, Node.js, Express, Socket.IO and MongoDB. Payments are simulated for demonstration.</p></div></div></section>
    <section className="section alt" id="contact"><div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 40 }}>
      <div className="stack"><div className="eyebrow">Contact</div><h2>Get in touch</h2>
        {[[Mail, 'hello@eventhub.lk'], [Phone, '+94 11 000 0000'], [MapPin, 'Colombo, Sri Lanka']].map(([I, t]) => <div key={t} className="row"><span className="cat-ico"><I size={16} /></span>{t}</div>)}</div>
      <form className="card pad stack" onSubmit={submit} noValidate>
        {sent && <Alert type="ok">Thanks! Your message has been noted. (Demo form - not sent anywhere.)</Alert>}
        <FormField label="Name" name="name" value={f.name} onChange={set('name')} error={errors.name} required />
        <FormField label="Email" name="email" value={f.email} onChange={set('email')} error={errors.email} required />
        <FormField label="Message" name="message" as="textarea" value={f.message} onChange={set('message')} error={errors.message} required />
        <button className="btn"><Send size={16} /> Send message</button></form></div></section>
  </>);
}
