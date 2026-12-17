// Real-time layer. Real mode = Socket.IO connected to the Node server; mock mode = in-browser event bus.
import { io } from 'socket.io-client';
import { USE_MOCK, TOKEN_KEY } from '../config';
import { bus } from '../mock/bus';

let socket = null;

export function connectSocket() {
  if (USE_MOCK || socket?.connected) return;
  socket?.disconnect();
  socket = io({ path: '/socket.io', auth: { token: localStorage.getItem(TOKEN_KEY) }, transports: ['websocket', 'polling'] });
}
export function disconnectSocket() { socket?.disconnect(); socket = null; }

// Subscribe to a server event. Returns an unsubscribe function.
export function onSocket(event, cb) {
  if (USE_MOCK) return bus.on(event, cb);
  const s = socket || (connectSocket(), socket);
  s?.on(event, cb);
  return () => s?.off(event, cb);
}
// Events used in this app:
//   'notification:new'  -> a Notification document for the logged-in user
//   'tickets:updated'   -> { eventId, ticketTypes: [...] } live ticket availability for an event page
