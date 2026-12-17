const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true }, // e.g. EH-7KQ2M9
    attendee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    ticketType: { type: mongoose.Schema.Types.ObjectId, ref: 'TicketType', required: true },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'confirmed' },
    paymentStatus: { type: String, default: 'simulated-paid' }, // payment is a DEMO - never store card data
  },
  { timestamps: true }
);
module.exports = mongoose.model('Booking', bookingSchema);
