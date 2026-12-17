// Member 6 - Booking
// Implement every endpoint below (see docs/API_CONTRACT.md for request/response shapes).
// Delete the notImplemented() placeholders as you go. Use routes/categories.routes.js as a pattern.
const router = require('express').Router();
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const models = require('../models');
const notify = require('../utils/notify');
const { emitToAll, emitToRole, emitToUser } = require('../sockets');

const notImplemented = (_req, _res) => { throw new HttpError(501, 'Not implemented yet - see TODO in this route file'); };

// TODO: Body {eventId,ticketTypeId,quantity}. Atomically decrement availableQuantity: TicketType.findOneAndUpdate({_id, availableQuantity:{$gte:qty}},{$inc:{availableQuantity:-qty}}). Create booking (reference EH-XXXXXX), notify attendee + organiser, then emitToAll("tickets:updated",{eventId,ticketTypes}).
router.post('/bookings', protect, authorize("attendee"), asyncHandler(notImplemented));

// TODO: My bookings; populate event{title,date,startTime,location,imageUrl,business{name}}, ticketType{name,price}.
router.get('/bookings/mine', protect, authorize("attendee"), asyncHandler(notImplemented));

// TODO: Bookings for events owned by my business; populate attendee{fullName,email,phone}. Declare BEFORE /bookings/:id.
router.get('/bookings/organiser', protect, authorize("organiser"), asyncHandler(notImplemented));

// TODO: One booking - attendee may only read their own.
router.get('/bookings/:id', protect, asyncHandler(notImplemented));

// TODO: Set cancelled, return tickets ($inc +qty), notify, emit tickets:updated. Not allowed for past events.
router.patch('/bookings/:id/cancel', protect, authorize("attendee"), asyncHandler(notImplemented));

// TODO: All bookings, populated.
router.get('/admin/bookings', protect, authorize("admin"), asyncHandler(notImplemented));

module.exports = router;
