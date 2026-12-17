import { CURRENCY } from '../config';

export const fmtDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => (d ? new Date(d.length === 10 ? d + 'T00:00:00' : d).toLocaleDateString('en-GB', opts) : '-');
export const fmtLongDate = (d) => fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-');
export const fmtTime = (t) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
export const fmtMoney = (n) => `${CURRENCY} ${Number(n || 0).toLocaleString('en-US')}`;
export const day = (d) => new Date(d + 'T00:00:00').getDate();
export const mon = (d) => new Date(d + 'T00:00:00').toLocaleString('en-GB', { month: 'short' });
export const isPast = (d) => d < new Date().toISOString().slice(0, 10);
export const initials = (name = '') => name.split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();
export const timeAgo = (iso) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return fmtDate(iso.slice(0, 10));
};
