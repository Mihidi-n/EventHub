import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, CalendarPlus, ShieldCheck, Ticket, Users, Bell, CheckCircle2 } from 'lucide-react';

export default function BusinessLanding() {
  return (<>
    <section className="page-hero" style={{ padding: '72px 0', position: 'relative', overflow: 'hidden' }}>
      <img src="/images/cta-business.svg" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: .25 }} />
      <div className="container" style={{ position: 'relative' }}>
        <div className="eyebrow" style={{ color: 'var(--lav)' }}>EventHub for Business</div>
        <h1 style={{ maxWidth: 700 }}>Everything you need to host and sell out your events.</h1>
        <p style={{ fontSize: '1.1rem' }}>Create your business account, get approved, and start publishing events with ticket types and live booking tracking.</p>
        <div className="row wrap" style={{ marginTop: 28 }}>
          <Link to="/business/register" className="btn light">Business Sign Up <ArrowRight size={16} /></Link>
          <Link to="/business/login" className="btn secondary" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)' }}>Business Login</Link>
          <Link to="/" className="btn ghost" style={{ color: 'var(--mist)' }}>Back to EventHub</Link></div>
      </div></section>
    <section className="section"><div className="container">
      <div className="section-head"><div><div className="eyebrow">Why EventHub</div><h2>Built for event organisers</h2></div></div>
      <div className="grid c3">{[[CalendarPlus, 'Create events in minutes', 'Add details, pick a category, upload an image and publish when ready.'], [Ticket, 'Flexible ticket types', 'Offer General, VIP or Early Bird tickets with their own prices and quantities.'], [BarChart3, 'Live booking dashboard', 'Track tickets sold, remaining stock and estimated revenue at a glance.'], [Bell, 'Real-time notifications', 'Get notified the moment someone books or cancels.'], [ShieldCheck, 'Verified organisers', 'Every business is reviewed by our admin team before publishing.'], [Users, 'Reach more attendees', 'Your events appear on the public site, in search and in categories.']].map(([I, t, p]) => (
        <div key={t} className="card pad stack" style={{ gap: 10 }}><span className="cat-ico" style={{ width: 48, height: 48, borderRadius: 14 }}><I size={22} /></span><h3>{t}</h3><p className="muted">{p}</p></div>))}</div></div></section>
    <section className="section alt"><div className="container">
      <div className="section-head"><div><div className="eyebrow">Getting started</div><h2>From sign-up to selling tickets</h2></div></div>
      <div className="steps">{['Create a business account', 'Complete your business profile', 'Wait for admin approval', 'Create events & tickets', 'Publish and manage bookings'].map((t, i) => (
        <div key={t} className="step"><div className="num"><CheckCircle2 size={28} /><i>{i + 1}</i></div><h3 style={{ fontSize: '1.05rem' }}>{t}</h3></div>))}</div>
      <div className="row" style={{ justifyContent: 'center', marginTop: 36 }}><Link to="/business/register" className="btn">Get started <ArrowRight size={16} /></Link></div></div></section>
  </>);
}
