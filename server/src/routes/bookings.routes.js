// Member 6 - Booking

const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const notify = require('../utils/notify');
const { emitToAll } = require('../sockets');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Business = require('../models/Business');
const TicketType = require('../models/TicketType');
const { randomInt } = require('node:crypto');

async function broadcastTicketUpdate(eventId) {
  try {
    const ticketTypes = await TicketType.find({
      event: eventId,
      isActive: true,
    });

    emitToAll('tickets:updated', {
      eventId: String(eventId),
      ticketTypes,
    });
  } catch (error) {
    console.error('Ticket update broadcast failed:', error);
  }
}

async function cancelBookingAndRestoreStock(booking) {
  if (!['pending', 'confirmed'].includes(booking.status)) {
    throw new HttpError(400, 'Booking is already cancelled');
  }

  // Atomically change the booking status
  const cancelled = await Booking.findOneAndUpdate(
    {
      _id: booking._id,
      status: booking.status,
    },
    {
      $set: { status: 'cancelled' },
    },
    { new: true }
  );

  if (!cancelled) {
    throw new HttpError(409, 'Booking status has already changed');
  }

  try {
    // Restore stock without exceeding the total ticket quantity
    const ticket = await TicketType.findOneAndUpdate(
      {
        _id: booking.ticketType,
        event: booking.event,
        $expr: {
          $lte: [
            { $add: ['$availableQuantity', booking.quantity] },
            '$totalQuantity',
          ],
        },
      },
      {
        $inc: { availableQuantity: booking.quantity },
      },
      { new: true }
    );

    if (!ticket) {
      throw new HttpError(409, 'Unable to restore ticket stock');
    }
  } catch (error) {
    // Restore the previous booking status if stock update fails
    await Booking.updateOne(
      { _id: booking._id, status: 'cancelled' },
      { $set: { status: booking.status } }
    );

    throw error;
  }

  return cancelled;
}

router.post(
  '/bookings',
  protect,
  authorize('attendee'),
  asyncHandler(async (req, res) => {
    const { eventId, ticketTypeId, quantity } = req.body || {};

    // Validate input
    const validId = value =>
      typeof value === 'string' &&
      /^[a-f\d]{24}$/i.test(value);

    if (!validId(eventId) || !validId(ticketTypeId)) {
      throw new HttpError(400, 'Invalid event or ticket type');
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      throw new HttpError(400, 'Quantity must be between 1 and 10');
    }

    // Check that the event exists
    const event = await Event.findById(eventId);

    if (!event || event.status !== 'published') {
      throw new HttpError(400, 'Event is not available for booking');
    }

    // Check whether the event date has passed (Sri Lanka time)
    const today = new Date(Date.now() + 330 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    if (event.date < today) {
      throw new HttpError(400, 'Cannot book a past event');
    }

    // Atomically reserve tickets
    const ticket = await TicketType.findOneAndUpdate(
      {
        _id: ticketTypeId,
        event: eventId,
        isActive: true,
        availableQuantity: { $gte: quantity },
      },
      {
        $inc: { availableQuantity: -quantity },
      },
      { new: true }
    );

    if (!ticket) {
      throw new HttpError(400, 'Not enough tickets available');
    }

    // Calculate price using the database
    const totalAmount = Math.round(ticket.price * quantity * 100) / 100;

    // Generate booking reference
    const reference = 'EH-' + randomInt(36 ** 6)
      .toString(36)
      .toUpperCase()
      .padStart(6, '0');

    let booking;

    try {
      // Save the booking
      booking = await Booking.create({
        reference,
        attendee: req.user._id,
        event: eventId,
        ticketType: ticketTypeId,
        quantity,
        totalAmount,
        status: 'confirmed',
        paymentStatus: 'simulated-paid',
      });
    } catch (error) {
      // Return the reserved stock if booking creation fails
      await TicketType.updateOne(
        { _id: ticket._id },
        { $inc: { availableQuantity: quantity } }
      );

      throw error;
    }
await broadcastTicketUpdate(eventId);
    await sendBookingNotifications(
  booking,
  event,
  'Booking confirmed',
  `Your booking ${booking.reference} for ${event.title} is confirmed.`,
  `A new booking ${booking.reference} was made for ${event.title}.`
);
    await booking.populate([
      {
        path: 'event',
        select: 'title date startTime location imageUrl business',
        populate: {
          path: 'business',
          select: 'name',
        },
      },
      {
        path: 'ticketType',
        select: 'name price',
      },
      {
        path: 'attendee',
        select: 'fullName email phone',
      },
    ]);

    res.status(201).json(booking);
  })
);
async function sendBookingNotifications(
  booking,
  event,
  title,
  attendeeMessage,
  organiserMessage
) {
  const data = {
    type: 'booking',
    relatedEvent: event._id,
    relatedBooking: booking._id,
  };

  const results = await Promise.allSettled([
    // Notify the attendee
    notify(booking.attendee, {
      ...data,
      title,
      message: attendeeMessage,
    }),

    // Notify the business organiser
    (async () => {
      const business = await Business.findById(
        event.business
      ).select('owner');

      if (!business?.owner) {
        throw new Error('Booking organiser not found');
      }

      return notify(business.owner, {
        ...data,
        title,
        message: organiserMessage,
      });
    })(),
  ]);

  // Log notification delivery failures
  results.forEach(result => {
    if (result.status === 'rejected') {
      console.error('Booking notification failed:', result.reason);
    }
  });
}
router.get(
  '/bookings/mine',
  protect,
  authorize('attendee'),
  asyncHandler(async (req, res) => {
    const bookings = await Booking.find({
      attendee: req.user._id,
    })
      .populate({
        path: 'event',
        select: 'title date startTime location imageUrl business',
        populate: {
          path: 'business',
          select: 'name',
        },
      })
      .populate('ticketType', 'name price')
      .populate('attendee', 'fullName email phone')
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  })
);

router.get(
  '/bookings/organiser',
  protect,
  authorize('organiser'),
  asyncHandler(async (req, res) => {
    // Find businesses owned by the organiser
    const businesses = await Business.find({
      owner: req.user._id,
    }).select('_id');

    const businessIds = businesses.map(b => b._id);

    // Find events belonging to those businesses
    const events = await Event.find({
      business: { $in: businessIds },
    }).select('_id');

    const eventIds = events.map(e => e._id);

    // Find bookings for those events
    const bookings = await Booking.find({
      event: { $in: eventIds },
    })
      .populate({
        path: 'event',
        select: 'title date startTime location imageUrl business',
        populate: {
          path: 'business',
          select: 'name',
        },
      })
      .populate('ticketType', 'name price')
      .populate('attendee', 'fullName email phone')
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  })
);

router.get(
  '/bookings/:id',
  protect,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    // Validate the MongoDB booking ID
    if (!/^[a-f\d]{24}$/i.test(id)) {
      throw new HttpError(404, 'Booking not found');
    }

    // Find the booking
    const booking = await Booking.findById(id);

    if (!booking) {
      throw new HttpError(404, 'Booking not found');
    }

    // Check access permissions
    let allowed = false;

    if (req.user.role === 'admin') {
      allowed = true;
    }

    if (req.user.role === 'attendee') {
      allowed =
        String(booking.attendee) === String(req.user._id);
    }

    if (req.user.role === 'organiser') {
      const event = await Event.findById(
        booking.event
      ).select('business');

      if (event) {
        const business = await Business.exists({
          _id: event.business,
          owner: req.user._id,
        });

        allowed = Boolean(business);
      }
    }

    if (!allowed) {
      throw new HttpError(404, 'Booking not found');
    }

    // Retrieve related booking information
    await booking.populate([
      {
        path: 'event',
        select: 'title date startTime location imageUrl business',
        populate: {
          path: 'business',
          select: 'name',
        },
      },
      {
        path: 'ticketType',
        select: 'name price',
      },
      {
        path: 'attendee',
        select: 'fullName email phone',
      },
    ]);

    res.status(200).json(booking);
  })
);

router.patch(
  '/bookings/:id/cancel',
  protect,
  authorize('attendee'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!/^[a-f\d]{24}$/i.test(id)) {
      throw new HttpError(404, 'Booking not found');
    }

    // Find only bookings owned by the logged-in attendee
    const booking = await Booking.findOne({
      _id: id,
      attendee: req.user._id,
    });

    if (!booking) {
      throw new HttpError(404, 'Booking not found');
    }

    const event = await Event.findById(booking.event);

    if (!event) {
      throw new HttpError(404, 'Event not found');
    }

    // Check whether the event date has passed
    const today = new Date(Date.now() + 330 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    if (event.date < today) {
      throw new HttpError(400, 'Cannot cancel a booking for a past event');
    }

    // Cancel booking and restore ticket stock
    const cancelled = await cancelBookingAndRestoreStock(booking);

    // Broadcast updated availability
    await broadcastTicketUpdate(event._id);

    // Send cancellation notifications
    await sendBookingNotifications(
      cancelled,
      event,
      'Booking cancelled',
      `Your booking ${cancelled.reference} for ${event.title} has been cancelled.`,
      `Booking ${cancelled.reference} for ${event.title} has been cancelled.`
    );

    await cancelled.populate([
      {
        path: 'event',
        select: 'title date startTime location imageUrl business',
        populate: {
          path: 'business',
          select: 'name',
        },
      },
      {
        path: 'ticketType',
        select: 'name price',
      },
      {
        path: 'attendee',
        select: 'fullName email phone',
      },
    ]);

    res.status(200).json(cancelled);
  })
);

router.get(
  '/admin/bookings',
  protect,
  authorize('admin'),
  asyncHandler(async (_req, res) => {
    const bookings = await Booking.find()
      .populate({
        path: 'event',
        select: 'title date startTime location imageUrl business',
        populate: {
          path: 'business',
          select: 'name',
        },
      })
      .populate('ticketType', 'name price')
      .populate('attendee', 'fullName email phone')
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  })
);
router.patch(
  '/admin/bookings/:id/status',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!/^[a-f\d]{24}$/i.test(id)) {
      throw new HttpError(404, 'Booking not found');
    }

    if (!['pending', 'confirmed', 'cancelled'].includes(status)) {
      throw new HttpError(400, 'Invalid booking status');
    }

    const booking = await Booking.findById(id);

    if (!booking) {
      throw new HttpError(404, 'Booking not found');
    }

    // Validate the status transition
    const allowedTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['cancelled'],
      cancelled: [],
    };

    if (!allowedTransitions[booking.status].includes(status)) {
      throw new HttpError(400, 'Invalid booking status transition');
    }

    const event = await Event.findById(booking.event);

    if (!event) {
      throw new HttpError(404, 'Event not found');
    }

    let updatedBooking;

    if (status === 'cancelled') {
      // Reuse cancellation logic and restore tickets
      updatedBooking = await cancelBookingAndRestoreStock(booking);

      await broadcastTicketUpdate(event._id);

      await sendBookingNotifications(
        updatedBooking,
        event,
        'Booking cancelled',
        `Your booking ${booking.reference} has been cancelled by an administrator.`,
        `Booking ${booking.reference} for ${event.title} was cancelled by an administrator.`
      );
    } else {
      // Confirm a pending booking
      updatedBooking = await Booking.findOneAndUpdate(
        {
          _id: id,
          status: 'pending',
        },
        {
          $set: { status: 'confirmed' },
        },
        { new: true }
      );

      if (!updatedBooking) {
        throw new HttpError(409, 'Booking status has already changed');
      }

      await sendBookingNotifications(
        updatedBooking,
        event,
        'Booking confirmed',
        `Your booking ${booking.reference} for ${event.title} has been confirmed.`,
        `Booking ${booking.reference} has been confirmed by an administrator.`
      );
    }

    await updatedBooking.populate([
      {
        path: 'event',
        select: 'title date startTime location imageUrl business',
        populate: {
          path: 'business',
          select: 'name',
        },
      },
      {
        path: 'ticketType',
        select: 'name price',
      },
      {
        path: 'attendee',
        select: 'fullName email phone',
      },
    ]);

    res.status(200).json(updatedBooking);
  })
);
module.exports = router;
router.delete(
  '/admin/bookings/:id',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!/^[a-f\d]{24}$/i.test(id)) {
      throw new HttpError(404, 'Booking not found');
    }

    // Only delete a cancelled booking
    const deleted = await Booking.findOneAndDelete({
      _id: id,
      status: 'cancelled',
    });

    if (!deleted) {
      const exists = await Booking.exists({ _id: id });

      if (!exists) {
        throw new HttpError(404, 'Booking not found');
      }

      throw new HttpError(400, 'Only cancelled bookings can be deleted');
    }

    res.status(200).json({ deleted: true });
  })
);