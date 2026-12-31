// Member 3 - Event
// Implement every endpoint below (see docs/API_CONTRACT.md for request/response shapes).
// Delete the notImplemented() placeholders as you go. Use routes/categories.routes.js as a pattern.
const router = require('express').Router();
const mongoose = require('mongoose');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const models = require('../models');
const notify = require('../utils/notify');
const { emitToAll, emitToRole, emitToUser } = require('../sockets');

const notImplemented = (_req, _res) => { throw new HttpError(501, 'Not implemented yet - see TODO in this route file'); };

// TODO: PUBLIC list: only status "published", date >= today. Query: search, category (id OR slug), location (city text), date (from), minPrice, maxPrice (compare against the event's lowest active ticket price), featured, popular, thisMonth, sort, page, limit. Return { data:[event], total, page, pages }. Populate category{name,slug} + business{name}; add minPrice & ticketsAvailable (aggregate TicketType).
router.get('/events', optionalAuth, asyncHandler(async (req, res) => {
  const {
    search, category, location, date,
    minPrice, maxPrice, featured, popular,
    thisMonth, sort, page = 1, limit = 9
  } = req.query;

  const today = new Date().toISOString().slice(0, 10);

  const filter = {
    status: 'published',
    date: { $gte: today },
  };

  if (category) {
    const categoryFilter = mongoose.Types.ObjectId.isValid(category)
      ? { _id: category }
      : { slug: category };

    const foundCategory = await models.EventCategory.findOne({
      ...categoryFilter,
      isActive: true,
    });

    if (!foundCategory) {
      return res.json({
        data: [],
        total: 0,
        page: Number(page),
        pages: 1,
      });
    }

    filter.category = foundCategory._id;
  }

  if (location) {
    filter.location = { $regex: location, $options: 'i' };
  }

  if (date) {
    filter.date.$gte = date > today ? date : today;
  }

  if (featured === 'true') filter.featured = true;
  if (popular === 'true') filter.popular = true;

  if (thisMonth === 'true') {
    const now = new Date();
    const lastDay = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0
    ).toISOString().slice(0, 10);

    filter.date.$lte = lastDay;
  }

  if (search) {
  const matchingCategories = await models.EventCategory.find({
    name: { $regex: search, $options: 'i' },
    isActive: true,
  }).select('_id');

  filter.$or = [
    { title: { $regex: search, $options: 'i' } },
    { location: { $regex: search, $options: 'i' } },
    { shortDescription: { $regex: search, $options: 'i' } },
    { category: { $in: matchingCategories.map(cat => cat._id) } },
  ];
}

  const events = await models.Event.find(filter)
    .populate('category', 'name slug')
    .populate('business', 'owner name description contactEmail logoUrl status')
    .lean();

  const eventIds = events.map(event => event._id);

  const tickets = await models.TicketType.find({
    event: { $in: eventIds },
    isActive: true,
  }).lean();

  const ticketInfo = {};

  for (const ticket of tickets) {
    const id = ticket.event.toString();

    if (!ticketInfo[id]) {
      ticketInfo[id] = {
        minPrice: ticket.price,
        ticketsAvailable: 0,
        ticketsSold: 0,
        soldOut: true,
      };
    }

    ticketInfo[id].minPrice = Math.min(
      ticketInfo[id].minPrice,
      ticket.price
    );

    ticketInfo[id].ticketsAvailable += ticket.availableQuantity;
    ticketInfo[id].ticketsSold += ticket.totalQuantity - ticket.availableQuantity;

    if (ticket.availableQuantity > 0) {
      ticketInfo[id].soldOut = false;
    }
  }

  let result = events.map(event => {
    const info = ticketInfo[event._id.toString()] || {
      minPrice: null,
      ticketsAvailable: 0,
      ticketsSold: 0,
      soldOut: false,
    };

    return { ...event, ...info };
  });

  
  if (minPrice !== undefined) {
  result = result.filter(
    event => event.minPrice !== null && event.minPrice >= Number(minPrice)
  );
}

if (maxPrice !== undefined) {
  result = result.filter(
    event => event.minPrice !== null && event.minPrice <= Number(maxPrice)
  );
}

  if (sort === 'price') {
    result.sort((a, b) => a.minPrice - b.minPrice);
  } else {
    result.sort((a, b) => a.date.localeCompare(b.date));
  }

  const total = result.length;
  const currentPage = Math.max(1, Number(page) || 1);
  const pageLimit = Math.max(1, Math.min(100, Number(limit) || 9));

  result = result.slice(
    (currentPage - 1) * pageLimit,
    currentPage * pageLimit
  );

  res.json({
    data: result,
    total,
    page: currentPage,
    pages: Math.max(1, Math.ceil(total / pageLimit)),
  });
}));

// TODO: Distinct city names (the text after the last comma in `location`) of published upcoming events, sorted A-Z, e.g. ["Colombo","Jaffna","Kandy"]. Feeds the Location dropdown on the Explore page. MUST be declared BEFORE /events/:id.
router.get('/events/locations', optionalAuth, asyncHandler(async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);

  const events = await models.Event.find({
    status: 'published',
    date: { $gte: today },
  }).select('location').lean();

  const locations = [...new Set(
    events
      .map(event => event.location.split(',').pop().trim())
      .filter(Boolean)
  )].sort();

  res.json(locations);
}));

// TODO: Events of MY business, with ticketsSold/ticketsAvailable. MUST be declared BEFORE /events/:id.
router.get('/events/mine', protect, authorize("organiser"), asyncHandler(async (req, res) => {
  const business = await models.Business.findOne({
    owner: req.user._id,
  });

  if (!business) {
    return res.json([]);
  }

  const events = await models.Event.find({
    business: business._id,
  })
    .populate('category', 'name slug')
    .populate('business', 'name description contactEmail logoUrl status')
    .sort({ date: -1 })
    .lean();

  const eventIds = events.map(event => event._id);

  const tickets = await models.TicketType.find({
    event: { $in: eventIds },
    isActive: true,
  }).lean();

  const ticketInfo = {};

  for (const ticket of tickets) {
    const id = ticket.event.toString();

    if (!ticketInfo[id]) {
      ticketInfo[id] = {
        ticketsSold: 0,
        ticketsAvailable: 0,
      };
    }

    ticketInfo[id].ticketsSold += ticket.totalQuantity - ticket.availableQuantity;
    ticketInfo[id].ticketsAvailable += ticket.availableQuantity;
  }

  const result = events.map(event => ({
    ...event,
    ticketsSold: ticketInfo[event._id.toString()]?.ticketsSold || 0,
    ticketsAvailable: ticketInfo[event._id.toString()]?.ticketsAvailable || 0,
  }));

  res.json(result);
}));

// TODO: One event + populated category/business + ticketTypes (active). Hide drafts from the public.
router.get('/events/:id', optionalAuth, asyncHandler(async (req, res) => {
  const event = await models.Event.findById(req.params.id)
    .populate('category', 'name slug')
    .populate('business', 'owner name description contactEmail logoUrl status')
    .lean();

  if (!event) {
    throw new HttpError(404, 'Event not found');
  }

  const user = req.user;

  const isAdmin = user?.role === 'admin';

  const isOwner =
    user?.role === 'organiser' &&
    event.business?.owner?.toString() === user._id.toString();

  const isPubliclyVisible = [
    'published',
    'cancelled',
    'completed',
  ].includes(event.status);

  if (!isAdmin && !isOwner && !isPubliclyVisible) {
    throw new HttpError(404, 'Event not found');
  }

  const tickets = await models.TicketType.find({
    event: event._id,
    isActive: true,
  }).lean();

  const ticketsSold = tickets.reduce(
    (total, ticket) => total + ticket.totalQuantity - ticket.availableQuantity,
    0
  );

  const ticketsAvailable = tickets.reduce(
    (total, ticket) => total + ticket.availableQuantity,
    0
  );

  const minPrice = tickets.length
    ? Math.min(...tickets.map(ticket => ticket.price))
    : null;

  const soldOut = tickets.length > 0 && ticketsAvailable === 0;

  res.json({
  ...event,
  minPrice,
  ticketsSold,
  ticketsAvailable,
  soldOut,
  ticketTypes: tickets,
});
}));
// TODO: Create. If status==="published" the business MUST be approved (enforce here, not only in React).
router.post('/events', protect, authorize("organiser"), asyncHandler(async (req, res) => {
  const business = await models.Business.findOne({
    owner: req.user._id,
  });

  if (!business) {
    throw new HttpError(400, 'Create your business profile first');
  }

  const {
    title,
    description,
    category,
    date,
    startTime,
    endTime,
    location,
    imageUrl,
    status,
  } = req.body;

  if (status === 'published' && business.status !== 'approved') {
    throw new HttpError(403, 'Your business must be approved before publishing events');
  }

  const categoryExists = await models.EventCategory.findOne({
    _id: category,
    isActive: true,
  });

  if (!categoryExists) {
    throw new HttpError(400, 'Invalid event category');
  }

  const event = await models.Event.create({
    business: business._id,
    title,
    description,
    shortDescription: description?.slice(0, 110) || '',
    category,
    date,
    startTime,
    endTime,
    location,
    imageUrl: imageUrl || '/images/events/contemporary-art-expo.svg',
    status: status || 'draft',
  });

  const result = await models.Event.findById(event._id)
    .populate('category', 'name slug')
    .populate('business', 'owner name description contactEmail logoUrl status')
    .lean();

  res.status(201).json(result);
}));

// TODO: Update (verify ownership: event.business.owner === req.user._id).
router.put('/events/:id', protect, authorize("organiser"), asyncHandler(async (req, res) => {
  const business = await models.Business.findOne({
    owner: req.user._id,
  });

  if (!business) {
    throw new HttpError(404, 'Business profile not found');
  }

  const event = await models.Event.findOne({
    _id: req.params.id,
    business: business._id,
  });

  if (!event) {
    throw new HttpError(404, 'Event not found');
  }
  if (['cancelled', 'completed'].includes(event.status)) {
  throw new HttpError(400, 'Cancelled or completed events cannot be edited');
}

  const {
    title,
    description,
    category,
    date,
    startTime,
    endTime,
    location,
    imageUrl,
    status,
  } = req.body;

  if (status === 'published' && business.status !== 'approved') {
    throw new HttpError(403, 'Your business must be approved before publishing events');
  }

  const categoryExists = await models.EventCategory.findOne({
    _id: category,
    isActive: true,
  });

  if (!categoryExists) {
    throw new HttpError(400, 'Invalid event category');
  }

  event.title = title;
  event.description = description;
  event.shortDescription = description?.slice(0, 110) || '';
  event.category = category;
  event.date = date;
  event.startTime = startTime;
  event.endTime = endTime;
  event.location = location;
  event.imageUrl = imageUrl || event.imageUrl;
  event.status = status || event.status;

  await event.save();

  const result = await models.Event.findById(event._id)
    .populate('category', 'name slug')
    .populate('business', 'name description contactEmail logoUrl status')
    .lean();

  res.json(result);
}));

// TODO: Body {status}. Publishing requires approved business. When cancelled -> notify attendees with bookings.
router.patch('/events/:id/status', protect, authorize("organiser", "admin"), asyncHandler(async (req, res) => {
  const { status } = req.body;

  const allowedStatuses = ['draft', 'published', 'unpublished', 'cancelled', 'completed'];

  if (!allowedStatuses.includes(status)) {
    throw new HttpError(400, 'Invalid event status');
  }

  const event = await models.Event.findById(req.params.id);

  if (!event) {
    throw new HttpError(404, 'Event not found');
  }
  const allowedTransitions = {
  draft: ['published', 'cancelled'],
  published: ['unpublished', 'cancelled'],
  unpublished: ['published', 'cancelled'],
};

if (!allowedTransitions[event.status]?.includes(status)) {
  throw new HttpError(400, 'Invalid event status transition');
}

  if (req.user.role === 'organiser') {
    const business = await models.Business.findOne({
      owner: req.user._id,
    });

    if (!business || event.business.toString() !== business._id.toString()) {
      throw new HttpError(403, 'Not your event');
    }
  }

  const business = await models.Business.findById(event.business);

  if (status === 'published' && business.status !== 'approved') {
    throw new HttpError(403, 'Your business must be approved before publishing events');
  }

  const wasCancelled = event.status === 'cancelled';

  event.status = status;
  await event.save();

  if (status === 'cancelled' && !wasCancelled) {
    const bookings = await models.Booking.find({
      event: event._id,
      status: { $ne: 'cancelled' },
    });

    for (const booking of bookings) {
      await notify(booking.attendee, {
        title: 'Event cancelled',
        message: `${event.title} has been cancelled by the organiser.`,
        type: 'event',
        relatedEvent: event._id,
      });
    }
  }

  const result = await models.Event.findById(event._id)
    .populate('category', 'name slug')
    .populate('business', 'name description contactEmail logoUrl status')
    .lean();

  res.json(result);
}));

// TODO: If bookings exist: archive (status "unpublished") & return {archived:true}, else delete & return {deleted:true}.
router.delete('/events/:id', protect, authorize("organiser"), asyncHandler(async (req, res) => {
  const business = await models.Business.findOne({
    owner: req.user._id,
  });

  if (!business) {
    throw new HttpError(404, 'Business profile not found');
  }

  const event = await models.Event.findOne({
    _id: req.params.id,
    business: business._id,
  });

  if (!event) {
    throw new HttpError(404, 'Event not found');
  }

  const bookings = await models.Booking.find({
    event: event._id,
  });

  if (bookings.length > 0) {
    event.status = 'unpublished';
    await event.save();

    return res.json({ archived: true });
  }

  await models.TicketType.deleteMany({
    event: event._id,
  });

  await event.deleteOne();

  res.json({ deleted: true });
}));

// TODO: All events (any status) with category+business populated.
router.get('/admin/events', protect, authorize("admin"), asyncHandler(async (req, res) => {
  const events = await models.Event.find()
    .populate('category', 'name slug')
    .populate('business', 'owner name description contactEmail logoUrl status')
    .sort({ createdAt: -1 })
    .lean();

res.json(events);
}));

// Admin: Update featured and popular flags
router.patch('/admin/events/:id/flags', protect, authorize("admin"), asyncHandler(async (req, res) => {
  const { featured, popular } = req.body;

  if (typeof featured !== 'boolean' && typeof popular !== 'boolean') {
    throw new HttpError(400, 'Provide featured or popular as a boolean');
  }

  const event = await models.Event.findById(req.params.id);

  if (!event) {
    throw new HttpError(404, 'Event not found');
  }

  if (typeof featured === 'boolean') {
    event.featured = featured;
  }

  if (typeof popular === 'boolean') {
    event.popular = popular;
  }

  await event.save();

  const result = await models.Event.findById(event._id)
    .populate('category', 'name slug')
    .populate('business', 'name description contactEmail logoUrl status')
    .lean();

  res.json(result);
}));

module.exports = router;

  