// Mock implementation of every API call. Mirrors docs/API_CONTRACT.md. State persists in localStorage.
import { buildSeed } from './seed';
import { bus } from './bus';
import { TOKEN_KEY } from '../config';

const KEY = 'eventhub_mock_v4';
let db = null;
const load = () => { if (db) return db; try { db = JSON.parse(localStorage.getItem(KEY)); } catch { /* ignore */ } if (!db) { db = buildSeed(); save(); } return db; };
const save = () => localStorage.setItem(KEY, JSON.stringify(db));
export const resetMock = () => { localStorage.removeItem(KEY); db = null; load(); };
const wait = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 220));
const fail = (msg, status = 400) => new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error(msg), { status })), 220));
const uid = (p) => p + Math.random().toString(36).slice(2, 9);
const today = () => new Date().toISOString().slice(0, 10);
const safeUser = ({ password, ...u }) => u;

const me = () => { const id = (localStorage.getItem(TOKEN_KEY) || '').replace('mock-', ''); return load().users.find((u) => u._id === id) || null; };
const need = (...roles) => { const u = me(); if (!u) throw Object.assign(new Error('Please log in first'), { status: 401 }); if (roles.length && !roles.includes(u.role)) throw Object.assign(new Error('You do not have permission'), { status: 403 }); return u; };
const run = (fn) => { try { return wait(fn()); } catch (e) { return fail(e.message, e.status); } };
const myBusiness = () => load().businesses.find((b) => b.owner === need('organiser')._id);

const byId = (arr, id) => arr.find((x) => x._id === id);
const popEvent = (e, full = true) => {
  const d = load(); const tk = d.tickets.filter((t) => t.event === e._id && t.isActive);
  const cat = byId(d.categories, e.category); const biz = byId(d.businesses, e.business);
  return { ...e, category: cat ? { _id: cat._id, name: cat.name, slug: cat.slug } : null, business: biz ? { _id: biz._id, name: biz.name, description: biz.description, contactEmail: biz.contactEmail, logoUrl: biz.logoUrl, status: biz.status } : null,
    minPrice: tk.length ? Math.min(...tk.map((t) => t.price)) : 0, ticketsAvailable: tk.reduce((s, t) => s + t.availableQuantity, 0), soldOut: tk.length > 0 && tk.every((t) => t.availableQuantity === 0),
    ticketsSold: d.tickets.filter((t) => t.event === e._id).reduce((s, t) => s + t.totalQuantity - t.availableQuantity, 0), ...(full ? { ticketTypes: tk } : {}) };
};
const popBooking = (b) => {
  const d = load(); const ev = byId(d.events, b.event); const tt = byId(d.tickets, b.ticketType); const at = byId(d.users, b.attendee); const biz = byId(d.businesses, ev?.business);
  return { ...b, event: ev ? { _id: ev._id, title: ev.title, date: ev.date, startTime: ev.startTime, location: ev.location, imageUrl: ev.imageUrl, business: biz && { _id: biz._id, name: biz.name } } : null,
    ticketType: tt ? { _id: tt._id, name: tt.name, price: tt.price } : null, attendee: at ? { _id: at._id, fullName: at.fullName, email: at.email, phone: at.phone } : null };
};
const notify = (recipient, title, message, type, extra = {}) => {
  const n = { _id: uid('n'), recipient, title, message, type, isRead: false, createdAt: new Date().toISOString(), ...extra };
  load().notifications.unshift(n); save(); bus.emit('notification:new', n); return n;
};
const session = (u) => ({ token: 'mock-' + u._id, user: safeUser(u) });

/* ---------------- AUTH + USERS (Member 1) ---------------- */
export const auth = {
  registerAttendee: (b) => run(() => reg(b, 'attendee')),
  registerBusiness: (b) => run(() => reg(b, 'organiser')),
  login: (email, password, portal) => run(() => {
    const u = load().users.find((x) => x.email.toLowerCase() === email.toLowerCase());
    if (!u || u.password !== password) throw new Error('Invalid email or password');
    if (u.status === 'inactive') throw new Error('This account has been deactivated. Contact support.');
    const want = { attendee: 'attendee', business: 'organiser', admin: 'admin' }[portal];
    if (u.role !== want) throw new Error(u.role === 'organiser' ? 'This is a business account. Please use EventHub for Business to log in.' : u.role === 'admin' ? 'Administrators log in from the admin portal.' : 'This is an attendee account. Please use the normal Login.');
    return session(u);
  }),
  me: () => run(() => safeUser(need())),
};
function reg(b, role) {
  const d = load();
  if (d.users.some((u) => u.email.toLowerCase() === b.email.toLowerCase())) throw new Error('An account with this email already exists');
  const u = { _id: uid('u_'), fullName: b.fullName, email: b.email, phone: b.phone, role, status: 'active', password: b.password, createdAt: new Date().toISOString() };
  d.users.push(u); save();
  d.users.filter((x) => x.role === 'admin').forEach((a) => notify(a._id, 'New user registered', `${u.fullName} created ${role === 'organiser' ? 'a business organiser' : 'an attendee'} account.`, 'system'));
  return session(u);
}
export const users = {
  updateMe: (b) => run(() => { const u = need(); Object.assign(u, { fullName: b.fullName, phone: b.phone, email: b.email }); save(); return safeUser(u); }),
  adminList: () => run(() => { need('admin'); return load().users.map(safeUser); }),
  adminSetStatus: (id, status) => run(() => { need('admin'); const u = byId(load().users, id); u.status = status; save(); return safeUser(u); }),
  adminUpdate: (id, b) => run(() => { need('admin'); const u = byId(load().users, id); Object.assign(u, { fullName: b.fullName, phone: b.phone }); save(); return safeUser(u); }),
};

/* ---------------- BUSINESS (Member 2) ---------------- */
export const business = {
  getMine: () => run(() => myBusiness() || null),
  saveMine: (b) => run(() => {
    const u = need('organiser'); const d = load(); let biz = myBusiness();
    if (!biz) { biz = { _id: uid('b'), owner: u._id }; d.businesses.push(biz); }
    Object.assign(biz, { name: b.name, description: b.description, contactEmail: b.contactEmail, contactNumber: b.contactNumber, address: b.address, logoUrl: b.logoUrl ?? biz.logoUrl ?? '' });
    if (b.submit || biz.status === 'rejected') { biz.status = 'pending'; biz.rejectionReason = ''; biz.submittedAt = new Date().toISOString(); d.users.filter((x) => x.role === 'admin').forEach((a) => notify(a._id, 'New business submission', `${biz.name} submitted a profile for approval.`, 'business')); }
    biz.status ||= 'pending'; save(); return biz;
  }),
  adminList: () => run(() => { need('admin'); const d = load(); return d.businesses.map((b) => ({ ...b, owner: safeUser(byId(d.users, b.owner) || {}) })); }),
  approve: (id) => run(() => { need('admin'); const b = byId(load().businesses, id); b.status = 'approved'; b.rejectionReason = ''; save(); notify(b.owner, 'Business approved', `${b.name} is approved. You can now publish events.`, 'business'); return b; }),
  reject: (id, reason) => run(() => { need('admin'); const b = byId(load().businesses, id); b.status = 'rejected'; b.rejectionReason = reason || 'Does not meet our requirements.'; save(); notify(b.owner, 'Business rejected', `${b.name} was rejected: ${b.rejectionReason}`, 'business'); return b; }),
};

/* ---------------- CATEGORIES (Member 4) ---------------- */
const withCount = (c) => ({ ...c, eventCount: load().events.filter((e) => e.category === c._id).length });
export const categories = {
  list: ({ all } = {}) => run(() => load().categories.filter((c) => all || c.isActive).map(withCount)),
  create: (b) => run(() => { need('admin'); const c = { _id: uid('c_'), name: b.name, slug: b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), description: b.description, isActive: true }; load().categories.push(c); save(); return withCount(c); }),
  update: (id, b) => run(() => { need('admin'); const c = byId(load().categories, id); Object.assign(c, { name: b.name, description: b.description }); save(); return withCount(c); }),
  setActive: (id, isActive) => run(() => { need('admin'); const c = byId(load().categories, id); c.isActive = isActive; save(); return withCount(c); }),
  remove: (id) => run(() => { need('admin'); const d = load(); if (d.events.some((e) => e.category === id)) throw new Error('Category is used by events. Deactivate it instead.'); d.categories = d.categories.filter((c) => c._id !== id); save(); return { deleted: true }; }),
};

/* ---------------- EVENTS (Member 3) ---------------- */
export const events = {
  list: (p = {}) => run(() => {
    const d = load(); const q = (p.search || '').toLowerCase(); const loc = (p.location || '').toLowerCase(); const now = today();
    const me2 = new Date(); const eom = `${me2.getFullYear()}-${String(me2.getMonth() + 1).padStart(2, '0')}-${String(new Date(me2.getFullYear(), me2.getMonth() + 1, 0).getDate()).padStart(2, '0')}`;
    let r = d.events.filter((e) => e.status === 'published' && e.date >= now).map((e) => popEvent(e, false));
    if (q) r = r.filter((e) => [e.title, e.location, e.shortDescription, e.category?.name].join(' ').toLowerCase().includes(q));
    if (p.category) r = r.filter((e) => e.category?._id === p.category || e.category?.slug === p.category);
    if (loc) r = r.filter((e) => e.location.toLowerCase().includes(loc));
    if (p.date) r = r.filter((e) => e.date >= p.date);
    if (p.featured) r = r.filter((e) => e.featured);
    if (p.popular) r = r.filter((e) => e.popular);
    if (p.thisMonth) r = r.filter((e) => e.date <= eom);
    if (p.minPrice) r = r.filter((e) => e.minPrice >= Number(p.minPrice));
    if (p.maxPrice) r = r.filter((e) => e.minPrice <= Number(p.maxPrice));
    r.sort((a, b) => (p.sort === 'price' ? a.minPrice - b.minPrice : a.date.localeCompare(b.date)));
    const limit = Number(p.limit) || 9, page = Number(p.page) || 1;
    return { data: r.slice((page - 1) * limit, page * limit), total: r.length, page, pages: Math.max(1, Math.ceil(r.length / limit)) };
  }),
  get: (id) => run(() => { const e = byId(load().events, id); if (!e) throw Object.assign(new Error('Event not found'), { status: 404 }); const u = me(); const owner = u && (u.role === 'admin' || byId(load().businesses, e.business)?.owner === u._id);
    if (!owner && e.status !== 'published' && e.status !== 'cancelled' && e.status !== 'completed') throw Object.assign(new Error('Event not found'), { status: 404 }); return popEvent(e); }),
  locations: () => run(() => [...new Set(load().events.filter((e) => e.status === 'published' && e.date >= today()).map((e) => e.location.split(',').pop().trim()))].sort()),
  mine: () => run(() => { const b = myBusiness(); return b ? load().events.filter((e) => e.business === b._id).map((e) => popEvent(e)).sort((a, c) => c.date.localeCompare(a.date)) : []; }),
  create: (b) => run(() => { const biz = myBusiness(); if (!biz) throw new Error('Create your business profile first'); if (b.status === 'published' && biz.status !== 'approved') throw new Error('Your business must be approved before publishing events');
    const e = { _id: uid('e'), business: biz._id, title: b.title, description: b.description, shortDescription: b.description.slice(0, 110), category: b.category, date: b.date, startTime: b.startTime, endTime: b.endTime, location: b.location, imageUrl: b.imageUrl || '/images/events/contemporary-art-expo.svg', status: b.status || 'draft', featured: false, popular: false, createdAt: new Date().toISOString() };
    load().events.push(e); save(); return popEvent(e); }),
  update: (id, b) => run(() => { const biz = myBusiness(); const e = byId(load().events, id); if (!e || e.business !== biz?._id) throw Object.assign(new Error('Event not found'), { status: 404 });
    if (b.status === 'published' && biz.status !== 'approved') throw new Error('Your business must be approved before publishing events');
    Object.assign(e, { title: b.title, description: b.description, shortDescription: b.description.slice(0, 110), category: b.category, date: b.date, startTime: b.startTime, endTime: b.endTime, location: b.location, imageUrl: b.imageUrl || e.imageUrl, status: b.status || e.status }); save(); return popEvent(e); }),
  setStatus: (id, status) => run(() => { const u = need('organiser', 'admin'); const d = load(); const e = byId(d.events, id); const biz = byId(d.businesses, e.business);
    if (u.role === 'organiser' && biz.owner !== u._id) throw Object.assign(new Error('Not your event'), { status: 403 });
    if (status === 'published' && biz.status !== 'approved') throw new Error('Your business must be approved before publishing events');
    e.status = status; save();
    if (status === 'cancelled') d.bookings.filter((b) => b.event === id && b.status !== 'cancelled').forEach((b) => notify(b.attendee, 'Event cancelled', `${e.title} has been cancelled by the organiser.`, 'event', { relatedEvent: id }));
    return popEvent(e); }),
  remove: (id) => run(() => { const d = load(); const e = byId(d.events, id); if (d.bookings.some((b) => b.event === id)) { e.status = 'unpublished'; save(); return { archived: true }; } d.events = d.events.filter((x) => x._id !== id); d.tickets = d.tickets.filter((t) => t.event !== id); save(); return { deleted: true }; }),
  adminList: () => run(() => { need('admin'); return load().events.map((e) => popEvent(e, false)); }),
};

/* ---------------- TICKETS (Member 5) ---------------- */
const sold = (t) => t.totalQuantity - t.availableQuantity;
export const tickets = {
  forEvent: (eventId) => run(() => load().tickets.filter((t) => t.event === eventId).map((t) => ({ ...t, soldQuantity: sold(t) }))),
  create: (eventId, b) => run(() => { need('organiser'); const t = { _id: uid('t'), event: eventId, name: b.name, description: b.description || '', price: Number(b.price), totalQuantity: Number(b.totalQuantity), availableQuantity: Number(b.totalQuantity), isActive: true }; load().tickets.push(t); save(); return t; }),
  update: (id, b) => run(() => { need('organiser'); const t = byId(load().tickets, id); const s = sold(t); if (Number(b.totalQuantity) < s) throw new Error(`Total quantity cannot be below tickets already sold (${s})`);
    Object.assign(t, { name: b.name, price: Number(b.price), description: b.description || '', totalQuantity: Number(b.totalQuantity), availableQuantity: Number(b.totalQuantity) - s }); save(); return t; }),
  remove: (id) => run(() => { need('organiser'); const d = load(); const t = byId(d.tickets, id); if (sold(t) > 0) { t.isActive = false; save(); return { deactivated: true }; } d.tickets = d.tickets.filter((x) => x._id !== id); save(); return { deleted: true }; }),
  setActive: (id, isActive) => run(() => { need('organiser'); const t = byId(load().tickets, id); t.isActive = isActive; save(); return t; }),
};

/* ---------------- BOOKINGS (Member 6) ---------------- */
const ticketsPayload = (eventId) => load().tickets.filter((t) => t.event === eventId && t.isActive);
export const bookings = {
  create: ({ eventId, ticketTypeId, quantity }) => run(() => {
    const u = need('attendee'); const d = load(); const e = byId(d.events, eventId); const t = byId(d.tickets, ticketTypeId);
    if (!e || e.status !== 'published') throw new Error('This event is not available for booking');
    if (!t || !t.isActive) throw new Error('Ticket type not available');
    if (quantity < 1 || quantity > 10) throw new Error('You can book 1 to 10 tickets at a time');
    if (t.availableQuantity < quantity) throw new Error(t.availableQuantity === 0 ? 'Sorry, this ticket type is sold out' : `Only ${t.availableQuantity} tickets left`);
    t.availableQuantity -= quantity;
    const b = { _id: uid('bk'), reference: 'EH-' + Math.random().toString(36).slice(2, 8).toUpperCase(), attendee: u._id, event: eventId, ticketType: ticketTypeId, quantity, totalAmount: t.price * quantity, status: 'confirmed', createdAt: new Date().toISOString() };
    d.bookings.unshift(b); save();
    notify(u._id, 'Booking confirmed', `Your booking ${b.reference} for ${e.title} is confirmed.`, 'booking', { relatedBooking: b._id, relatedEvent: eventId });
    notify(byId(d.businesses, e.business).owner, 'New booking', `${u.fullName} booked ${quantity} x ${t.name} for ${e.title}.`, 'booking', { relatedBooking: b._id, relatedEvent: eventId });
    bus.emit('tickets:updated', { eventId, ticketTypes: ticketsPayload(eventId) });
    return popBooking(b);
  }),
  mine: () => run(() => load().bookings.filter((b) => b.attendee === need('attendee')._id).map(popBooking).sort((a, c) => c.createdAt.localeCompare(a.createdAt))),
  get: (id) => run(() => { const u = need(); const b = byId(load().bookings, id); if (!b || (u.role === 'attendee' && b.attendee !== u._id)) throw Object.assign(new Error('Booking not found'), { status: 404 }); return popBooking(b); }),
  cancel: (id) => run(() => {
    const u = need('attendee'); const d = load(); const b = byId(d.bookings, id);
    if (!b || b.attendee !== u._id) throw Object.assign(new Error('Booking not found'), { status: 404 });
    const e = byId(d.events, b.event); if (b.status === 'cancelled') throw new Error('Already cancelled'); if (e.date < today()) throw new Error('Past events cannot be cancelled');
    b.status = 'cancelled'; byId(d.tickets, b.ticketType).availableQuantity += b.quantity; save();
    notify(u._id, 'Booking cancelled', `Your booking ${b.reference} for ${e.title} was cancelled.`, 'booking', { relatedBooking: b._id, relatedEvent: e._id });
    notify(byId(d.businesses, e.business).owner, 'Booking cancelled', `${u.fullName} cancelled booking ${b.reference} for ${e.title}.`, 'booking', { relatedBooking: b._id, relatedEvent: e._id });
    bus.emit('tickets:updated', { eventId: e._id, ticketTypes: ticketsPayload(e._id) }); return popBooking(b);
  }),
  organiserList: () => run(() => { const biz = myBusiness(); const d = load(); const ids = d.events.filter((e) => e.business === biz?._id).map((e) => e._id); return d.bookings.filter((b) => ids.includes(b.event)).map(popBooking); }),
  adminList: () => run(() => { need('admin'); return load().bookings.map(popBooking); }),
};

/* ---------------- NOTIFICATIONS (Member 7) ---------------- */
export const notifications = {
  mine: () => run(() => load().notifications.filter((n) => n.recipient === need()._id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
  markRead: (id) => run(() => { const n = byId(load().notifications, id); n.isRead = true; save(); return n; }),
  markAllRead: () => run(() => { const u = need(); load().notifications.forEach((n) => { if (n.recipient === u._id) n.isRead = true; }); save(); return { ok: true }; }),
  remove: (id) => run(() => { const d = load(); d.notifications = d.notifications.filter((n) => n._id !== id); save(); return { deleted: true }; }),
  adminList: () => run(() => { need('admin'); const d = load(); return d.notifications.map((n) => ({ ...n, recipient: safeUser(byId(d.users, n.recipient) || { fullName: 'Unknown' }) })); }),
};
