// Member 5 - TicketType
// Ticket types for an event + the live "tickets left" numbers (see docs/API_CONTRACT.md).
const router = require('express').Router();
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { Event, Business, TicketType, Booking } = require('../models');
const { emitToAll } = require('../sockets');

/* ---------------- small helpers ---------------- */

// Tell every browser that is looking at this event that the ticket numbers changed.
async function broadcast(eventId) {
  const ticketTypes = await TicketType.find({ event: eventId, isActive: true }).sort('createdAt');
  emitToAll('tickets:updated', { eventId: String(eventId), ticketTypes });
}

// The event must exist AND belong to the logged-in organiser's business.
// Anything else is "not found" so we never leak that someone else's event exists.
async function loadOwnEvent(eventId, user) {
  const business = await Business.findOne({ owner: user._id });
  const event = business && (await Event.findOne({ _id: eventId, business: business._id }));
  if (!event) throw new HttpError(404, 'Event not found');
  return event;
}

// Same idea but starting from a ticket id.
async function loadOwnTicket(ticketId, user) {
  const ticket = await TicketType.findById(ticketId);
  if (!ticket) throw new HttpError(404, 'Ticket type not found');
  const event = await loadOwnEvent(ticket.event, user);
  return { ticket, event };
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// name must be unique inside one event (ignoring upper/lower case)
async function assertNameFree(eventId, name, exceptId) {
  const clash = await TicketType.findOne({
    event: eventId,
    name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' },
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });
  if (clash) throw new HttpError(409, `A ticket type named "${name}" already exists for this event`);
}

// Check the body. For create all 3 fields are needed; for update missing fields keep their old value.
function readBody(body, current = {}) {
  // reject the wrong kind of value before anything is converted (stops an object becoming the text "[object Object]")
  if (body.name !== undefined && typeof body.name !== 'string') throw new HttpError(400, 'Ticket name must be text');
  if (body.description !== undefined && typeof body.description !== 'string') throw new HttpError(400, 'Description must be text');
  if (body.price === null || body.totalQuantity === null) throw new HttpError(400, 'Price and quantity are required');

  const name = String(body.name ?? current.name ?? '').trim();
  const price = body.price === undefined || body.price === '' ? current.price : Number(body.price);
  const totalQuantity = body.totalQuantity === undefined || body.totalQuantity === '' ? current.totalQuantity : Number(body.totalQuantity);
  const description = body.description !== undefined ? String(body.description).trim() : current.description;

  if (!name) throw new HttpError(400, 'Ticket name is required');
  if (name.length > 60) throw new HttpError(400, 'Ticket name is too long (max 60 characters)');
  if (price === undefined || !Number.isFinite(price) || price < 0) throw new HttpError(400, 'Price must be a number, 0 or more');
  if (totalQuantity === undefined || !Number.isInteger(totalQuantity) || totalQuantity < 1) throw new HttpError(400, 'Quantity must be a whole number of at least 1');
  if (totalQuantity > 1000000) throw new HttpError(400, 'Quantity is too large');
  if (description && description.length > 300) throw new HttpError(400, 'Description is too long (max 300 characters)');
  return { name, price, totalQuantity, description: description || '' };
}

const closedEvent = (event) => ['cancelled', 'completed'].includes(event.status);

/* ---------------- READ ---------------- */

// Ticket types for an event. Owner/admin see all, everyone else sees active ones of a published event.
router.get('/events/:eventId/tickets', optionalAuth, asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId);
  if (!event) throw new HttpError(404, 'Event not found');

  let isManager = req.user?.role === 'admin';
  if (!isManager && req.user?.role === 'organiser') {
    const business = await Business.findOne({ owner: req.user._id });
    isManager = !!business && String(business._id) === String(event.business);
  }
  if (!isManager && event.status !== 'published') throw new HttpError(404, 'Event not found');

  const tickets = await TicketType.find({ event: event._id, ...(isManager ? {} : { isActive: true }) }).sort('createdAt');
  res.json(tickets);
}));

// How many of each ticket were sold and the money earned (only confirmed bookings count as money).
router.get('/events/:eventId/ticket-stats', protect, authorize('organiser'), asyncHandler(async (req, res) => {
  const event = await loadOwnEvent(req.params.eventId, req.user);
  const tickets = await TicketType.find({ event: event._id }).sort('createdAt');
  const money = await Booking.aggregate([
    { $match: { event: event._id, status: 'confirmed' } },
    { $group: { _id: '$ticketType', revenue: { $sum: '$totalAmount' } } },
  ]);
  const revenueById = Object.fromEntries(money.map((m) => [String(m._id), m.revenue]));
  res.json(tickets.map((t) => ({ ticketTypeId: t._id, name: t.name, sold: t.soldQuantity, revenue: revenueById[String(t._id)] || 0 })));
}));

/* ---------------- CREATE ---------------- */

router.post('/events/:eventId/tickets', protect, authorize('organiser'), asyncHandler(async (req, res) => {
  const event = await loadOwnEvent(req.params.eventId, req.user);
  if (closedEvent(event)) throw new HttpError(400, `You cannot add tickets to a ${event.status} event`);
  const { name, price, totalQuantity, description } = readBody(req.body);
  await assertNameFree(event._id, name);

  const ticket = await TicketType.create({ event: event._id, name, price, totalQuantity, description, availableQuantity: totalQuantity });
  await broadcast(event._id);
  res.status(201).json(ticket);
}));

/* ---------------- UPDATE ---------------- */

// Edit name / price / quantity. The quantity can never go below what is already sold.
router.put('/tickets/:id', protect, authorize('organiser'), asyncHandler(async (req, res) => {
  const { ticket, event } = await loadOwnTicket(req.params.id, req.user);
  if (closedEvent(event)) throw new HttpError(400, `You cannot edit tickets of a ${event.status} event`);
  const { name, price, totalQuantity, description } = readBody(req.body, ticket);
  await assertNameFree(event._id, name, ticket._id);

  const sold = ticket.soldQuantity;
  if (totalQuantity < sold) throw new HttpError(400, `Total quantity cannot be below the ${sold} tickets already sold`);

  // ONE database command: the filter re-checks "sold <= new total" at the very moment of saving,
  // and availableQuantity = new total - sold is worked out from the live value.
  // So a booking that lands at the same time can never make the numbers wrong.
  const soldNow = { $subtract: ['$totalQuantity', '$availableQuantity'] };
  const updated = await TicketType.findOneAndUpdate(
    { _id: ticket._id, $expr: { $lte: [soldNow, totalQuantity] } },
    [{ $set: { name: { $literal: name }, price, description: { $literal: description }, availableQuantity: { $subtract: [totalQuantity, soldNow] }, totalQuantity, updatedAt: '$$NOW' } }],
    { new: true, updatePipeline: true } // updatePipeline lets Mongoose accept the [ { $set } ] form
  );
  if (!updated) throw new HttpError(400, 'More tickets were just sold - total quantity cannot be that low. Please reload and try again');

  await broadcast(event._id);
  res.json(updated);
}));

// Switch a ticket type on or off.
router.patch('/tickets/:id/active', protect, authorize('organiser'), asyncHandler(async (req, res) => {
  if (typeof req.body.isActive !== 'boolean') throw new HttpError(400, 'isActive must be true or false');
  const { ticket, event } = await loadOwnTicket(req.params.id, req.user);
  ticket.isActive = req.body.isActive;
  await ticket.save();
  await broadcast(event._id);
  res.json(ticket);
}));

/* ---------------- DELETE ---------------- */

// Any booking at all (even a cancelled one) still points at this ticket -> only switch it off.
// Nothing was ever booked -> really delete it.
router.delete('/tickets/:id', protect, authorize('organiser'), asyncHandler(async (req, res) => {
  const { ticket, event } = await loadOwnTicket(req.params.id, req.user);

  // A cancelled booking gives its tickets back, so "total == available" alone is NOT proof that nothing was booked.
  // Look for bookings directly.
  const hasBookings = await Booking.exists({ ticketType: ticket._id });
  if (!hasBookings) {
    // Still double-check at the moment of deleting that nothing is sold (sold = total - available).
    const del = await TicketType.deleteOne({ _id: ticket._id, $expr: { $eq: ['$totalQuantity', '$availableQuantity'] } });
    if (del.deletedCount === 1) {
      await broadcast(event._id);
      return res.json({ deleted: true });
    }
  }
  await TicketType.updateOne({ _id: ticket._id }, { isActive: false });
  await broadcast(event._id);
  res.json({ deactivated: true });
}));

module.exports = router;