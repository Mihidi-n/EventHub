const http = require('http');
const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const { initSocket } = require('./sockets');

(async () => {
  await connectDB();
  const server = http.createServer(app);
  initSocket(server); // WebSockets share the same port as the REST API
  server.listen(env.port, () => console.log(`[server] API + WebSocket listening on :${env.port}`));
})().catch((e) => { console.error(e); process.exit(1); });
