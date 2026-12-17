import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, MapPin, Search } from 'lucide-react';
import { eventService, categoryService } from '../../services';
import useAsync from '../../hooks/useAsync';
import EventCard from '../../components/EventCard';
import BusinessCTA from '../../components/BusinessCTA';
import { DataState, EventImage, Alert } from '../../components/UI';
import { DEALS } from '../../config';
import { fmtDate, fmtTime } from '../../utils/format';

function Hero({ events }) {
  const [i, setI] = useState(0); const n = events.length;
  useEffect(() => { if (n < 2) return undefined; const t = setInterval(() => setI((x) => (x + 1) % n), 6000); return () => clearInterval(t); }, [n, i]);
  if (!n) return null;
  return (
    <section className="hero" aria-roledescription="carousel" aria-label="Popular events">
      {events.map((e, idx) => (
        <div key={e._id} className={`slide ${idx === i ? 'on' : ''}`} aria-hidden={idx !== i}>
          <EventImage src={e.imageUrl} alt={e.title} />
          <div className="slide-body"><div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-start' }}>
            <span className="badge" style={{ background: 'rgba(245,242,255,.2)', color: '#fff' }}>{e.category?.name} &middot; Popular</span>
            <h1>{e.title}</h1><p>{e.shortDescription}</p>
            <div className="slide-meta"><span><Calendar size={16} />{fmtDate(e.date)}, {fmtTime(e.startTime)}</span><span><MapPin size={16} />{e.location}</span></div>
            <Link to={`/events/${e._id}`} className="btn light" tabIndex={idx === i ? 0 : -1}>View Details <ArrowRight size={16} /></Link></div></div>
        </div>))}
      <button className="hero-arrow l" onClick={() => setI((i - 1 + n) % n)} aria-label="Previous slide"><ChevronLeft /></button>
      <button className="hero-arrow r" onClick={() => setI((i + 1) % n)} aria-label="Next slide"><ChevronRight /></button>
      <div className="dots">{events.map((e, idx) => <button key={e._id} className={idx === i ? 'on' : ''} onClick={() => setI(idx)} aria-label={`Slide ${idx + 1}`} />)}</div>
    </section>
  );
}

const Section = ({ eyebrow, title, sub, to, more, alt, children }) => (
  <section className={`section ${alt ? 'alt' : ''}`}><div className="container">
    <div className="section-head"><div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>{to && <Link to={to} className="btn secondary">{more || 'View More'} <ArrowRight size={16} /></Link>}</div>{children}</div></section>
);

export default function Home() {
  const hero = useAsync(() => eventService.list({ popular: true, limit: 5 }), []);
  const featured = useAsync(() => eventService.list({ featured: true, limit: 4 }), []);
  const month = useAsync(() => eventService.list({ thisMonth: true, limit: 4 }), []);
  const cats = useAsync(() => categoryService.list(), []);
  const nav = useNavigate(); const [q, setQ] = useState('');
  const grid = (s) => (<DataState state={s} empty={<p className="muted">No events to show right now.</p>}>{(r) => <div className="grid c4">{r.data.map((e) => <EventCard key={e._id} event={e} />)}</div>}</DataState>);
  return (<>
    {hero.data && <Hero events={hero.data.data} />}
    {!hero.data && !hero.loading && hero.error && <div className="container" style={{ padding: 24 }}><Alert type="bad">{hero.error}</Alert></div>}
    <div className="container" id="hero-search" style={{ marginTop: -36, position: 'relative', zIndex: 6 }}>
      <form className="card" style={{ padding: 14, display: 'flex', gap: 10, boxShadow: 'var(--shadow)', borderRadius: 999 }} role="search"
        onSubmit={(e) => { e.preventDefault(); nav(`/events${q.trim() ? `?search=${encodeURIComponent(q.trim())}` : ''}`); }}>
        <Search style={{ margin: '10px 4px 0 14px', color: 'var(--violet)', flex: 'none' }} size={20} />
        <input className="input" style={{ border: 0, boxShadow: 'none', background: 'transparent' }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by event, artist or venue..." aria-label="Search events" />
        <button className="btn" type="submit">Search</button></form>
    </div>

    <Section eyebrow="Don't miss out" title="Featured & upcoming events" to="/events" more="View More">{grid(featured)}</Section>

    <Section eyebrow="Browse" title="Find your vibe" sub="Explore events by category." alt>
      <DataState state={cats}>{(r) => <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>{r.map((c) => (
        <Link key={c._id} to={`/events?category=${c._id}`} className="cat-card"><img src={`/images/categories/${c.slug}.svg`} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} /><div>{c.name}</div></Link>))}</div>}</DataState>
    </Section>

    <Section eyebrow="EventHub deals" title="Offers & promotions" sub="Featured by the EventHub team.">
      <div className="grid c3">{DEALS.map((d) => (<div key={d.id} className="deal"><img src={d.image} alt="" loading="lazy" /><span className="off">{d.off}</span><h3>{d.title}</h3><p style={{ color: 'var(--mist)' }}>{d.text}</p><code>Use code {d.code}</code></div>))}</div>
    </Section>

    <Section eyebrow="This month" title="Events happening this month" sub="Plan your month with these upcoming events." to="/events" more="View More" alt>{grid(month)}</Section>

    <BusinessCTA />
  </>);
}
