// Member 5 - TicketType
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

// TODO: Ticket types for an event (organiser/admin: all; public: active only). Include soldQuantity.
router.get('/events/:eventId/tickets', optionalAuth, asyncHandler(notImplemented));

// TODO: Create. availableQuantity = totalQuantity. Verify event ownership.
router.post('/events/:eventId/tickets', protect, authorize("organiser"), asyncHandler(notImplemented));

// TODO: Update name/price/totalQuantity. Reject if totalQuantity < sold. availableQuantity = total - sold.
router.put('/tickets/:id', protect, authorize("organiser"), asyncHandler(notImplemented));

// TODO: If sold > 0 -> deactivate {deactivated:true}, else delete {deleted:true}.
router.delete('/tickets/:id', protect, authorize("organiser"), asyncHandler(notImplemented));

// TODO: Body {isActive}.
router.patch('/tickets/:id/active', protect, authorize("organiser"), asyncHandler(notImplemented));

module.exports = router;
