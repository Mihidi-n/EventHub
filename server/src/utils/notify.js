const Notification = require('../models/Notification');
const { emitToUser } = require('../sockets');

// Create a notification in MongoDB AND push it live over Socket.IO.
// Usage: await notify(user._id, { title, message, type: 'booking', relatedEvent, relatedBooking })
module.exports = async function notify(recipientId, data) {
  const n = await Notification.create({ recipient: recipientId, ...data });
  emitToUser(recipientId, 'notification:new', n.toJSON());
  return n;
};
