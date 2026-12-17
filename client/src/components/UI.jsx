import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ChevronRight, Eye, EyeOff, Inbox, X, Music, Cpu, Utensils, Trophy, Palette, Briefcase, HeartPulse, PartyPopper, Tag } from 'lucide-react';

export const CAT_ICONS = { music: Music, tech: Cpu, food: Utensils, sports: Trophy, art: Palette, business: Briefcase, wellness: HeartPulse, festival: PartyPopper };
export const CatIcon = ({ slug, size = 18 }) => { const I = CAT_ICONS[slug] || Tag; return <I size={size} />; };

export const FALLBACK_IMG = '/images/events/contemporary-art-expo.svg';
export const EventImage = ({ src, alt = '', ...p }) => (
  <img src={src || FALLBACK_IMG} alt={alt} loading="lazy" onError={(e) => { if (!e.currentTarget.dataset.f) { e.currentTarget.dataset.f = 1; e.currentTarget.src = FALLBACK_IMG; } }} {...p} />
);

const TONE = { published: 'ok', confirmed: 'ok', approved: 'ok', active: 'ok', completed: 'info', pending: 'warn', draft: 'warn', unpublished: 'warn', inactive: 'bad', cancelled: 'bad', rejected: 'bad' };
export const StatusBadge = ({ status }) => <span className={`badge ${TONE[status] || 'info'}`}>{status}</span>;

export function FormField({ label, error, hint, required, type = 'text', as, children, ...props }) {
  const [show, setShow] = useState(false);
  const id = props.id || props.name;
  let control;
  if (as === 'select') control = <select id={id} {...props}>{children}</select>;
  else if (as === 'textarea') control = <textarea id={id} {...props} />;
  else if (type === 'password') control = (<div className="pw"><input id={id} type={show ? 'text' : 'password'} {...props} /><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>);
  else control = <input id={id} type={type} {...props} />;
  return (<div className={`field ${error ? 'err' : ''}`}><label htmlFor={id}>{label}{required && <span className="req"> *</span>}</label>{control}{hint && !error && <span className="hint">{hint}</span>}{error && <span className="msg">{error}</span>}</div>);
}

export const Loading = ({ label = 'Loading...' }) => (<div role="status" aria-label={label}><div className="spinner" /></div>);
export const EmptyState = ({ icon: I = Inbox, title = 'Nothing here yet', text, action }) => (<div className="empty"><div className="ico"><I size={30} /></div><h3>{title}</h3>{text && <p>{text}</p>}{action && <div style={{ marginTop: 16 }}>{action}</div>}</div>);
export const ErrorState = ({ message, onRetry }) => (<div className="empty"><div className="ico" style={{ background: 'var(--bad-bg)', color: 'var(--bad)' }}><AlertCircle size={30} /></div><h3>Something went wrong</h3><p>{message}</p>{onRetry && <button className="btn secondary" style={{ marginTop: 16 }} onClick={() => onRetry()}>Try again</button>}</div>);
export const Alert = ({ type = 'info', children }) => <div className={`alert ${type}`}>{children}</div>;

// Wrap any data-driven block: shows loading / error / empty / content
export function DataState({ state, empty, children }) {
  if (state.loading) return <Loading />;
  if (state.error) return <ErrorState message={state.error} onRetry={state.reload} />;
  if (Array.isArray(state.data) && !state.data.length && empty) return empty;
  return children(state.data);
}

export const PageHeader = ({ title, subtitle, action }) => (<div className="row between wrap"><div className="page-title"><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</div>);
export const StatCard = ({ icon: I, label, value }) => (<div className="card stat"><div className="ico"><I size={22} /></div><div><b>{value}</b><span>{label}</span></div></div>);

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (<nav className="pagination" aria-label="Pagination">
    <button disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
    {Array.from({ length: pages }, (_, i) => i + 1).map((n) => <button key={n} className={n === page ? 'on' : ''} onClick={() => onChange(n)}>{n}</button>)}
    <button disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
  </nav>);
}

// Reusable table with built-in client-side pagination + empty state
export function DataTable({ columns, rows, pageSize = 8, empty }) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  useEffect(() => { if (page > pages) setPage(1); }, [pages, page]);
  if (!rows.length) return empty || <EmptyState title="No records found" text="Try changing your search or filters." />;
  const slice = rows.slice((page - 1) * pageSize, page * pageSize);
  return (<>
    <div className="table-wrap"><table className="tbl"><thead><tr>{columns.map((c) => <th key={c.label}>{c.label}</th>)}</tr></thead>
      <tbody>{slice.map((r, i) => <tr key={r._id || i}>{columns.map((c) => <td key={c.label}>{c.render ? c.render(r) : r[c.key]}</td>)}</tr>)}</tbody></table></div>
    <div style={{ padding: '0 16px 16px' }}><Pagination page={page} pages={pages} onChange={setPage} /></div>
  </>);
}

export function Modal({ title, subtitle, onClose, children }) {
  useEffect(() => { const h = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onClose]);
  return (<div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className="modal" role="dialog" aria-modal="true" aria-label={title}>
    <div className="row between" style={{ alignItems: 'flex-start' }}><div><h3>{title}</h3>{subtitle && <p className="muted">{subtitle}</p>}</div><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
    <div style={{ marginTop: 18 }}>{children}</div></div></div>);
}

// Confirmation before destructive actions: <ConfirmDialog open title message confirmLabel danger onConfirm onCancel />
export function ConfirmDialog({ open, title = 'Are you sure?', message, confirmLabel = 'Confirm', danger = true, onConfirm, onCancel, children }) {
  const [busy, setBusy] = useState(false);
  if (!open) return null;
  return (<Modal title={title} onClose={onCancel}>
    <p className="muted">{message}</p>{children}
    <div className="row" style={{ justifyContent: 'flex-end', marginTop: 22 }}>
      <button className="btn secondary" onClick={onCancel}>Keep it</button>
      <button className={`btn ${danger ? 'danger' : ''}`} disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }}>{busy ? 'Working...' : confirmLabel}</button>
    </div></Modal>);
}

export const BackLink = ({ to, children }) => <Link to={to} className="btn ghost sm" style={{ alignSelf: 'flex-start' }}>&larr; {children}</Link>;
export const Tabs = ({ value, onChange, options }) => (<div className="tabs">{options.map((o) => <button key={o.value ?? o} className={`tab ${value === (o.value ?? o) ? 'on' : ''}`} onClick={() => onChange(o.value ?? o)}>{o.label ?? o}</button>)}</div>);
