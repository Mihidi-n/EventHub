import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, Search, Ticket, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { categoryService, eventService } from '../services';
import { EventImage } from './UI';
import ProfileMenu, { menuFor } from './ProfileMenu';
import { fmtDate } from '../utils/format';
import Logo from './Logo';

function EventsDropdown({ open, setOpen }) {
  const [cats, setCats] = useState([]); const [pop, setPop] = useState([]);
  useEffect(() => { categoryService.list().then(setCats).catch(() => {}); eventService.list({ popular: true, limit: 4 }).then((r) => setPop(r.data)).catch(() => {}); }, []);
  return (
    <div className={`mega ${open ? 'open' : ''}`} role="menu">
      <div><h4>Categories</h4>{cats.map((c) => (<Link key={c._id} to={`/events?category=${c._id}`} onClick={() => setOpen(false)}>{c.name}</Link>))}</div>
      <div className="pop"><h4>Popular events</h4>{pop.map((e) => (<Link key={e._id} to={`/events/${e._id}`} onClick={() => setOpen(false)}><EventImage src={e.imageUrl} alt="" /><span>{e.title}<small>{fmtDate(e.date)} &middot; {e.location.split(',')[1] || e.location}</small></span></Link>))}</div>
    </div>
  );
}

export default function PublicNavbar() {
  const { user, logout } = useAuth(); const { unread } = useNotifications(); const nav = useNavigate(); const { pathname } = useLocation();
  const [q, setQ] = useState(''); const [mobile, setMobile] = useState(false); const [mega, setMega] = useState(false);
  const [heroSearchVisible, setHeroSearchVisible] = useState(pathname === '/');
  const wrap = useRef(null);

  useEffect(() => { // close dropdown on outside click / Escape (touch + keyboard support)
    const out = (e) => wrap.current && !wrap.current.contains(e.target) && setMega(false);
    const esc = (e) => e.key === 'Escape' && setMega(false);
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc); };
  }, []);

  // Home page only: while the big search bar under the hero is on screen, hide the navbar search.
  // Once the user scrolls past it, the navbar search appears. Every other page always shows it.
  useEffect(() => {
    if (pathname !== '/') { setHeroSearchVisible(false); return undefined; }
    const check = () => { const el = document.getElementById('hero-search'); setHeroSearchVisible(!!el && el.getBoundingClientRect().bottom > 76); };
    check(); const t = setTimeout(check, 150);
    window.addEventListener('scroll', check, { passive: true }); window.addEventListener('resize', check);
    return () => { clearTimeout(t); window.removeEventListener('scroll', check); window.removeEventListener('resize', check); };
  }, [pathname]);

  const submit = (e) => { e.preventDefault(); nav(`/events${q ? `?search=${encodeURIComponent(q)}` : ''}`); setMobile(false); };
  const close = () => setMobile(false);
  return (
    <header className={`nav ${mobile ? 'open' : ''}`}>
      <div className="container nav-inner">
        <Link to="/" className="logo" onClick={close}><Logo /></Link>
        <nav className="nav-links" aria-label="Main">
          <NavLink to="/events" end className="nav-link" onClick={close}>Explore Events</NavLink>
          <div className="mega-wrap" ref={wrap}>
            <button className="nav-link" aria-expanded={mega} aria-haspopup="true" onClick={() => setMega(!mega)}>Events <ChevronDown size={16} /></button>
            <EventsDropdown open={mega} setOpen={(v) => { setMega(v); close(); }} />
          </div>
          <NavLink to="/about" className="nav-link" onClick={close}>About / Contact</NavLink>
        </nav>
        <form className={`nav-search ${heroSearchVisible ? 'hidden' : ''}`} onSubmit={submit} role="search" aria-hidden={heroSearchVisible}>
          <Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events, venues..." aria-label="Search events" tabIndex={heroSearchVisible ? -1 : 0} /></form>
        <div className="nav-actions">
          {user ? <div className="hide-m"><ProfileMenu /></div> : (<>
            <Link to="/login" className="btn ghost sm hide-m">Login</Link>
            <Link to="/register" className="btn sm hide-m">Register</Link>
          </>)}
        </div>
        <button className="icon-btn menu-toggle" onClick={() => setMobile(!mobile)} aria-label="Menu">{mobile ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
      {mobile && (
        <div className="container" style={{ paddingBottom: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Link className="nav-link" to="/events" onClick={close}>Explore Events</Link><Link className="nav-link" to="/about" onClick={close}>About / Contact</Link>
          <form onSubmit={submit} className="nav-search" style={{ maxWidth: '100%', display: 'block', marginLeft: 0 }}><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events..." /></form>
          {user ? (<>
            {menuFor(user.role).map(([to, label, , badge]) => <Link key={to} className="nav-link" to={to} onClick={close}>{label}{badge && unread > 0 && <span className="pop-badge" style={{ marginLeft: 8 }}>{unread}</span>}</Link>)}
            <button className="btn secondary block" onClick={() => { logout(); close(); }}>Logout</button></>)
            : (<div className="row"><Link className="btn secondary" style={{ flex: 1 }} to="/login" onClick={close}>Login</Link><Link className="btn" style={{ flex: 1 }} to="/register" onClick={close}>Register</Link></div>)}
        </div>
      )}
    </header>
  );
}
