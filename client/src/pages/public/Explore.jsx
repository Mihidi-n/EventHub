import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SearchX, SlidersHorizontal, X } from 'lucide-react';
import { eventService, categoryService } from '../../services';
import useAsync from '../../hooks/useAsync';
import EventCard from '../../components/EventCard';
import { DataState, EmptyState, Pagination } from '../../components/UI';
import { fmtMoney } from '../../utils/format';

const LIMIT = 9; const PRICE_MAX = 15000; const STEP = 500;
const FILTER_KEYS = ['category', 'minPrice', 'maxPrice', 'location', 'date'];

// Dual-handle price slider (two overlapping range inputs)
function PriceRange({ value: [lo, hi], onChange }) {
  const pct = (v) => (v / PRICE_MAX) * 100;
  return (<div>
    <div className="range"><div className="track"><div className="fill" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} /></div>
      <input type="range" min={0} max={PRICE_MAX} step={STEP} value={lo} aria-label="Minimum price" onChange={(e) => onChange([Math.min(Number(e.target.value), hi - STEP), hi])} />
      <input type="range" min={0} max={PRICE_MAX} step={STEP} value={hi} aria-label="Maximum price" onChange={(e) => onChange([lo, Math.max(Number(e.target.value), lo + STEP)])} /></div>
    <div className="range-labels"><span>{fmtMoney(lo)}</span><span>{fmtMoney(hi)}{hi >= PRICE_MAX ? '+' : ''}</span></div></div>);
}

export default function Explore() {
  const [sp, setSp] = useSearchParams(); const get = (k) => sp.get(k) || '';
  const [showFilters, setShowFilters] = useState(false);
  const cats = useAsync(() => categoryService.list(), []);
  const locs = useAsync(() => eventService.locations(), []);
  const page = Number(sp.get('page')) || 1;
  const events = useAsync(() => eventService.list({ ...Object.fromEntries(sp.entries()), limit: LIMIT, page }), [sp.toString()]);

  // Every filter is applied instantly by writing it into the URL (so results are shareable / back-button friendly)
  const update = (patch) => {
    const n = Object.fromEntries(sp.entries());
    Object.entries(patch).forEach(([k, v]) => { if (v === '' || v == null) delete n[k]; else n[k] = v; });
    delete n.page; setSp(n);
  };
  const goPage = (p) => { const n = Object.fromEntries(sp.entries()); n.page = p; setSp(n); window.scrollTo({ top: 200, behavior: 'smooth' }); };

  // price slider keeps its own state while dragging, then commits to the URL after a short pause
  const urlPrice = () => [Number(sp.get('minPrice')) || 0, Number(sp.get('maxPrice')) || PRICE_MAX];
  const [price, setPrice] = useState(urlPrice);
  useEffect(() => { setPrice(urlPrice()); }, [sp.get('minPrice'), sp.get('maxPrice')]); // eslint-disable-line
  useEffect(() => {
    const [lo, hi] = price; const [cl, ch] = urlPrice();
    if (lo === cl && hi === ch) return undefined;
    const t = setTimeout(() => update({ minPrice: lo > 0 ? lo : '', maxPrice: hi < PRICE_MAX ? hi : '' }), 350);
    return () => clearTimeout(t);
  }, [price]); // eslint-disable-line

  const hasFilters = FILTER_KEYS.some((k) => sp.get(k));
  const clearFilters = () => { const n = {}; ['search', 'sort'].forEach((k) => sp.get(k) && (n[k] = sp.get(k))); setSp(n); };
  const selected = get('category');

  return (<>
    <section className="page-hero compact"><div className="container"><h1>Explore events</h1><p>Concerts, summits, festivals, workshops and more happening across Sri Lanka.</p></div></section>
    <div className="container explore">
      <aside className={`card filters ${showFilters ? 'open' : ''}`} aria-label="Filters">
        <div className="row between"><h3 style={{ fontSize: '1.1rem' }}>Filters</h3>{hasFilters && <button className="link-btn" onClick={clearFilters}>Clear all</button>}</div>

        <div className="filter-group"><h4>Category</h4>
          {(cats.data || []).map((c) => { const on = selected === c._id || selected === c.slug;
            return (<label key={c._id} className="check"><input type="checkbox" checked={on} onChange={() => update({ category: on ? '' : c._id })} />{c.name}</label>); })}</div>

        <div className="filter-group"><h4>Price range</h4><PriceRange value={price} onChange={setPrice} />
          <small className="muted" style={{ marginTop: 6 }}>Based on each event's lowest ticket price</small></div>

        <div className="filter-group"><h4>Location</h4>
          <select className="input" value={get('location')} onChange={(e) => update({ location: e.target.value })} aria-label="Location">
            <option value="">All locations</option>{(locs.data || []).map((l) => <option key={l} value={l}>{l}</option>)}</select></div>

        <div className="filter-group"><h4>Date</h4>
          <input className="input" type="date" value={get('date')} onChange={(e) => update({ date: e.target.value })} aria-label="Events from this date" />
          <small className="muted">Shows events on or after this date</small></div>
      </aside>

      <div>
        <div className="row between wrap" style={{ marginBottom: 20 }}>
          <div className="row wrap">
            <button className="btn secondary sm filters-toggle" onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={15} /> {showFilters ? 'Hide filters' : 'Filters'}</button>
            <p className="muted">{events.data ? <><b style={{ color: 'var(--ink)' }}>{events.data.total}</b> events found</> : ' '}</p>
            {get('search') && <span className="chip">Search: "{get('search')}"<button onClick={() => update({ search: '' })} aria-label="Clear search"><X size={12} /></button></span>}
          </div>
          <div className="row"><label htmlFor="sort" className="muted" style={{ fontSize: '.88rem' }}>Sort by</label>
            <select id="sort" className="input" style={{ width: 'auto' }} value={get('sort') || 'date'} onChange={(e) => update({ sort: e.target.value === 'date' ? '' : e.target.value })}><option value="date">Upcoming first</option><option value="price">Price: low to high</option></select></div>
        </div>
        <div style={{ minHeight: 300 }}>
          <DataState state={events}>{(r) => !r.data.length
            ? <EmptyState icon={SearchX} title="No events match your filters" text="Try changing or clearing some filters." action={<button className="btn" onClick={() => setSp({})}>Reset everything</button>} />
            : (<><div className="grid c3">{r.data.map((e) => <EventCard key={e._id} event={e} />)}</div><Pagination page={r.page} pages={r.pages} onChange={goPage} /></>)}</DataState>
        </div>
      </div>
    </div></>);
}
