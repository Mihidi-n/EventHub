// One place that decides: mock data or real API.
// Each entity's REAL calls are defined below with the endpoint from docs/API_CONTRACT.md.
// The member who owns an entity can adjust only their block.
import http, { data } from './http';
import { USE_MOCK } from '../config';
import * as mock from '../mock/api';

const pick = (m, real) => (USE_MOCK ? m : real);

/* Member 1 - User / Auth */
export const authService = pick(mock.auth, {
  registerAttendee: (b) => data(http.post('/auth/register', b)),
  registerBusiness: (b) => data(http.post('/auth/business/register', b)),
  login: (email, password, portal) => data(http.post(portal === 'business' ? '/auth/business/login' : portal === 'admin' ? '/auth/admin/login' : '/auth/login', { email, password })),
  me: () => data(http.get('/auth/me')),
});
export const userService = pick(mock.users, {
  updateMe: (b) => data(http.put('/users/me', b)),
  adminList: () => data(http.get('/admin/users')),
  adminSetStatus: (id, status) => data(http.patch(`/admin/users/${id}/status`, { status })),
  adminUpdate: (id, b) => data(http.put(`/admin/users/${id}`, b)),
});

/* Member 2 - Business */
export const businessService = pick(mock.business, {
  getMine: () => data(http.get('/businesses/me')),
  saveMine: (b) => data(http.put('/businesses/me', b)),
  adminList: () => data(http.get('/admin/businesses')),
  approve: (id) => data(http.patch(`/admin/businesses/${id}/approve`)),
  reject: (id, reason) => data(http.patch(`/admin/businesses/${id}/reject`, { reason })),
});

/* Member 3 - Event */
export const eventService = pick(mock.events, {
  list: (params) => data(http.get('/events', { params })),
  locations: () => data(http.get('/events/locations')),
  get: (id) => data(http.get(`/events/${id}`)),
  mine: () => data(http.get('/events/mine')),
  create: (b) => data(http.post('/events', b)),
  update: (id, b) => data(http.put(`/events/${id}`, b)),
  setStatus: (id, status) => data(http.patch(`/events/${id}/status`, { status })),
  remove: (id) => data(http.delete(`/events/${id}`)),
  adminList: () => data(http.get('/admin/events')),
});

/* Member 4 - EventCategory */
export const categoryService = pick(mock.categories, {
  list: (params) => data(http.get('/categories', { params })),
  create: (b) => data(http.post('/categories', b)),
  update: (id, b) => data(http.put(`/categories/${id}`, b)),
  setActive: (id, isActive) => data(http.patch(`/categories/${id}/active`, { isActive })),
  remove: (id) => data(http.delete(`/categories/${id}`)),
});

/* Member 5 - TicketType */
export const ticketService = pick(mock.tickets, {
  forEvent: (eventId) => data(http.get(`/events/${eventId}/tickets`)),
  create: (eventId, b) => data(http.post(`/events/${eventId}/tickets`, b)),
  update: (id, b) => data(http.put(`/tickets/${id}`, b)),
  remove: (id) => data(http.delete(`/tickets/${id}`)),
  setActive: (id, isActive) => data(http.patch(`/tickets/${id}/active`, { isActive })),
});

/* Member 6 - Booking */
export const bookingService = pick(mock.bookings, {
  create: (b) => data(http.post('/bookings', b)),
  mine: () => data(http.get('/bookings/mine')),
  get: (id) => data(http.get(`/bookings/${id}`)),
  cancel: (id) => data(http.patch(`/bookings/${id}/cancel`)),
  organiserList: () => data(http.get('/bookings/organiser')),
  adminList: () => data(http.get('/admin/bookings')),

  // New admin booking operations
  adminSetStatus: (id, status) =>
    data(http.patch(`/admin/bookings/${id}/status`, { status })),

  adminRemove: (id) =>
    data(http.delete(`/admin/bookings/${id}`)),
});


/* Member 7 - Notification */
export const notificationService = pick(mock.notifications, {
  mine: () => data(http.get('/notifications/mine')),
  markRead: (id) => data(http.patch(`/notifications/${id}/read`)),
  markAllRead: () => data(http.patch('/notifications/read-all')),
  remove: (id) => data(http.delete(`/notifications/${id}`)),
  adminList: () => data(http.get('/admin/notifications')),
});
