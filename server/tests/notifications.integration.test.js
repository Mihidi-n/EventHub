// Real integration test. Run with the client and server dependencies installed.
// TEST_MONGO_URI supplies a MongoDB server; a unique temporary DB is always created.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createRequire } = require('node:module');
const path = require('node:path');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomUUID() + randomUUID();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Notification } = require('../src/models');
const { signToken } = require('../src/utils/token');
const app = require('../src/app');
const { initSocket } = require('../src/sockets');
const notify = require('../src/utils/notify');
const { io: clientIO } = createRequire(path.resolve(__dirname, '../../client/package.json'))('socket.io-client');

const once = (emitter, event, timeout = 5000) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => { emitter.off(event, handler); reject(new Error('Timed out waiting for ' + event)); }, timeout);
  function handler(...args) { clearTimeout(timer); resolve(args[0]); }
  emitter.once(event, handler);
});
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('Member 7 real MongoDB / API / Socket.IO integration', { timeout: 90000 }, async (t) => {
  const dbName = 'eventhub_notifications_test_' + randomUUID().replace(/-/g, '');
  const uri = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017';
  let server, io, port, base;
  const clients = [];
  async function startServer(requested = 0) {
    server = http.createServer(app);
    io = initSocket(server);
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(requested, '127.0.0.1', resolve); });
    port = server.address().port;
    base = 'http://127.0.0.1:' + port;
  }
  const stopServer = async () => { if (io) await new Promise(resolve => io.close(resolve)); io = null; };
  const request = async (method, route, token, body) => {
    const res = await fetch(base + '/api' + route, {
      method, headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: res.status, body: await res.json() };
  };
  const makeClient = (token, options = {}) => {
    const socket = clientIO(base, { autoConnect: false, auth: { token }, forceNew: true, reconnectionDelay: 100, reconnectionDelayMax: 500, ...options });
    clients.push(socket);
    return socket;
  };
  const connect = async (token) => { const s = makeClient(token); const connected = once(s, 'connect'); s.connect(); await connected; return s; };

  try {
    await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 5000 });
    await Promise.all([User.init(), Notification.init()]);
    const passwordHash = await bcrypt.hash('TestPassword123', 4);
    const create = (fullName, role, status = 'active') => User.create({ fullName, role, status, email: fullName.toLowerCase() + '@example.test', passwordHash });
    const [a, b, org, admin, inactive] = await Promise.all([
      create('Alice', 'attendee'), create('Bob', 'attendee'), create('Organiser', 'organiser'), create('Admin', 'admin'), create('Inactive', 'attendee', 'inactive'),
    ]);
    const ta = signToken(a), tb = signToken(b), to = signToken(org), td = signToken(admin), ti = signToken(inactive);
    await startServer();
    let notification, sa, sb, so, sd;
    await t.test('1. authenticated REST access and role restrictions', async () => {
      assert.equal((await request('GET', '/notifications/mine')).status, 401);
      assert.equal((await request('GET', '/notifications/mine', ti)).status, 403);
      assert.equal((await request('GET', '/admin/notifications', ta)).status, 403);
      assert.equal((await request('POST', '/admin/notifications', ta, { title: 'x', message: 'y', audience: 'all' })).status, 403);
    });
    await t.test('2. socket rejects invalid and inactive credentials', async () => {
      for (const token of [undefined, 'not-a-valid-jwt', ti]) {
        const s = makeClient(token, { reconnection: false });
        const rejection = once(s, 'connect_error');
        s.connect(); assert.match((await rejection).message, /unauthorised/); s.disconnect();
      }
      [sa, sb, so, sd] = await Promise.all([connect(ta), connect(tb), connect(to), connect(td)]);
    });
    await t.test('3. notify persists before private live delivery', async () => {
      let leaked = 0;
      const observer = () => leaked++;
      sb.on('notification:new', observer); so.on('notification:new', observer); sd.on('notification:new', observer);
      const delivery = once(sa, 'notification:new');
      notification = await notify(a._id, { title: 'Booking update', message: 'Your booking is confirmed.', type: 'booking' });
      const payload = await delivery;
      assert.equal(payload._id, String(notification._id));
      assert.equal(payload.recipient, String(a._id));
      assert.ok(await Notification.exists({ _id: notification._id, isRead: false }));
      await wait(200);
      assert.equal(leaked, 0);
      for (const s of [sb, so, sd]) s.off('notification:new', observer);
    });
    await t.test('4. own inbox only; admin populated recipient; newest first', async () => {
      const newer = await notify(a._id, { title: 'Newer', message: 'New system update' });
      assert.deepEqual((await request('GET', '/notifications/mine', ta)).body.map(n => n._id), [String(newer._id), String(notification._id)]);
      assert.deepEqual((await request('GET', '/notifications/mine', tb)).body, []);
      const list = await request('GET', '/admin/notifications', td);
      assert.equal(list.status, 200);
      assert.equal(list.body.find(n => n._id === String(notification._id)).recipient.fullName, 'Alice');
    });
    await t.test('5. mark one/read all: owner-only and persisted', async () => {
      const id = String(notification._id);
      assert.equal((await request('PATCH', '/notifications/' + id + '/read', tb)).status, 404);
      assert.equal((await request('PATCH', '/notifications/' + id + '/read', td)).status, 404);
      assert.equal((await request('PATCH', '/notifications/invalid/read', ta)).status, 404);
      assert.equal((await request('PATCH', '/notifications/' + id + '/read', ta)).body.isRead, true);
      await notify(b._id, { title: 'Bob update', message: 'Keep unread' });
      assert.deepEqual((await request('PATCH', '/notifications/read-all', ta)).body, { ok: true });
      assert.equal(await Notification.countDocuments({ recipient: a._id, isRead: false }), 0);
      assert.equal(await Notification.countDocuments({ recipient: b._id, isRead: false }), 1);
    });
    await t.test('6. delete own, deny foreign delete, admin delete any and refresh signal', async () => {
      const id = String(notification._id);
      assert.equal((await request('DELETE', '/notifications/' + id, tb)).status, 404);
      const update = once(sa, 'notification:changed');
      assert.deepEqual((await request('DELETE', '/notifications/' + id, td)).body, { deleted: true });
      await update;
      assert.equal(await Notification.findById(id), null);
      const own = (await request('GET', '/notifications/mine', tb)).body[0]._id;
      assert.equal((await request('DELETE', '/notifications/' + own, tb)).status, 200);
    });
    await t.test('7. announcement validation and all three audiences', async () => {
      for (const body of [{ audience: 'admin', title: 'x', message: 'y' }, { audience: 'all', title: ' ', message: 'y' }, { audience: 'all', title: 'x', message: 'a'.repeat(1001) }]) {
        assert.equal((await request('POST', '/admin/notifications', td, body)).status, 400);
      }
      for (const [audience, recipients, sockets] of [
        ['attendee', [a, b], [sa, sb]], ['organiser', [org], [so]], ['all', [a,b,org,admin], [sa,sb,so,sd]],
      ]) {
        const title = 'Announcement ' + audience;
        const expectedLive = sockets.map(s => once(s, 'notification:new'));
        const r = await request('POST', '/admin/notifications', td, { audience, title, message: 'System maintenance' });
        assert.equal(r.status, 201);
        assert.equal(r.body.sent, recipients.length);
        const actual = await Notification.find({ title }).lean();
        assert.deepEqual(actual.map(n => String(n.recipient)).sort(), recipients.map(u => String(u._id)).sort());
        assert.ok(actual.every(n => n.type === 'system' && !n.isRead));
        assert.ok((await Promise.all(expectedLive)).every(n => n.title === title));
      }
      assert.equal(await Notification.countDocuments({ recipient: inactive._id }), 0);
    });
    await t.test('8. server restart reconnects; offline notifications recovered from REST', async () => {
      const disconnected = once(sa, 'disconnect');
      await stopServer();
      await disconnected;
      const offline = await notify(a._id, { title: 'Offline message', message: 'Persisted while server was offline.' });
      const reconnected = once(sa, 'connect', 12000);
      await startServer(port);
      await reconnected;
      const inbox = await request('GET', '/notifications/mine', ta);
      assert.ok(inbox.body.some(n => n._id === String(offline._id)));
      const next = once(sa, 'notification:new');
      await notify(a._id, { title: 'Online again', message: 'Live after reconnection.' });
      assert.equal((await next).title, 'Online again');
    });
    await t.test('9. inbox maximum 100 with read-all covering older records', async () => {
      const more = Array.from({ length: 105 }, (_, i) => ({ recipient: a._id, title: 'Test ' + i, message: 'Bulk fixture', type: 'system' }));
      await Notification.insertMany(more);
      assert.equal((await request('GET', '/notifications/mine', ta)).body.length, 100);
      await request('PATCH', '/notifications/read-all', ta);
      assert.equal(await Notification.countDocuments({ recipient: a._id, isRead: false }), 0);
    });
  } finally {
    clients.forEach((s) => s.disconnect());
    await stopServer();
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
