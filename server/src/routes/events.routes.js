// Member 3 - Event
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

// TODO: PUBLIC list: only status "published", date >= today. Query: search, category (id OR slug), location (city text), date (from), minPrice, maxPrice (compare against the event's lowest active ticket price), featured, popular, thisMonth, sort, page, limit. Return { data:[event], total, page, pages }. Populate category{name,slug} + business{name}; add minPrice & ticketsAvailable (aggregate TicketType).
router.get('/events', optionalAuth, asyncHandler(notImplemented));

// TODO: Distinct city names (the text after the last comma in `location`) of published upcoming events, sorted A-Z, e.g. ["Colombo","Jaffna","Kandy"]. Feeds the Location dropdown on the Explore page. MUST be declared BEFORE /events/:id.
router.get('/events/locations', optionalAuth, asyncHandler(notImplemented));

// TODO: Events of MY business, with ticketsSold/ticketsAvailable. MUST be declared BEFORE /events/:id.
router.get('/events/mine', protect, authorize("organiser"), asyncHandler(notImplemented));

// TODO: One event + populated category/business + ticketTypes (active). Hide drafts from the public.
router.get('/events/:id', optionalAuth, asyncHandler(notImplemented));

// TODO: Create. If status==="published" the business MUST be approved (enforce here, not only in React).
router.post('/events', protect, authorize("organiser"), asyncHandler(notImplemented));

// TODO: Update (verify ownership: event.business.owner === req.user._id).
router.put('/events/:id', protect, authorize("organiser"), asyncHandler(notImplemented));

// TODO: Body {status}. Publishing requires approved business. When cancelled -> notify attendees with bookings.
router.patch('/events/:id/status', protect, authorize("organiser","admin"), asyncHandler(notImplemented));

// TODO: If bookings exist: archive (status "unpublished") & return {archived:true}, else delete & return {deleted:true}.
router.delete('/events/:id', protect, authorize("organiser"), asyncHandler(notImplemented));

// TODO: All events (any status) with category+business populated.
router.get('/admin/events', protect, authorize("admin"), asyncHandler(notImplemented));

module.exports = router;
