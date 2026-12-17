// Tiny event bus that fakes Socket.IO when running in mock mode (works across components in one tab,
// and across browser tabs via the BroadcastChannel so you can demo "multi-client" updates).
const listeners = {};
const chan = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('eventhub-mock') : null;
const local = (ev, payload) => (listeners[ev] || []).forEach((cb) => cb(payload));
if (chan) chan.onmessage = (m) => local(m.data.ev, m.data.payload);
export const bus = {
  on(ev, cb) { (listeners[ev] ||= []).push(cb); return () => { listeners[ev] = listeners[ev].filter((f) => f !== cb); }; },
  emit(ev, payload) { local(ev, payload); chan?.postMessage({ ev, payload }); },
};
