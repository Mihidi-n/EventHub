const { Server } = require('socket.io');
const env = require('../config/env');
const { verifyToken } = require('../utils/token');

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, { cors: { origin: env.clientOrigins, credentials: true } });

  // Authenticate every socket connection with the same JWT used for REST
  io.use((socket, next) => {
    try { socket.user = verifyToken(socket.handshake.auth?.token); next(); }
    catch { next(new Error('unauthorised')); }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`);      // private room for this user
    socket.join(`role:${socket.user.role}`);    // e.g. broadcast to all admins
    console.log(`[socket] ${socket.user.role} ${socket.user.id} connected`);
    socket.on('disconnect', () => {});
  });
  return io;
}

const getIO = () => io;
// Send an event to ONE user (all of their open tabs/devices)
const emitToUser = (userId, event, payload) => io?.to(`user:${userId}`).emit(event, payload);
// Send to everyone with a role, e.g. emitToRole('admin', ...)
const emitToRole = (role, event, payload) => io?.to(`role:${role}`).emit(event, payload);
// Public live updates, e.g. ticket counts on an event page (connected clients only)
const emitToAll = (event, payload) => io?.emit(event, payload);

module.exports = { initSocket, getIO, emitToUser, emitToRole, emitToAll };
