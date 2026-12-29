const mongoose = require('mongoose');

const isWholeNumber = { validator: Number.isInteger, message: '{PATH} must be a whole number' };

const ticketSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    name: { type: String, required: [true, 'Ticket name is required'], trim: true, maxlength: [60, 'Ticket name is too long (max 60 characters)'] },
    description: { type: String, default: '', trim: true, maxlength: 300 },
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    totalQuantity: { type: Number, required: [true, 'Quantity is required'], min: [1, 'Quantity must be at least 1'], validate: isWholeNumber },
    availableQuantity: { type: Number, required: true, min: 0, validate: isWholeNumber }, // backend is the source of truth - update atomically ($inc with a $gte filter)
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
// soldQuantity is derived: totalQuantity - availableQuantity
ticketSchema.virtual('soldQuantity').get(function () { return this.totalQuantity - this.availableQuantity; });
ticketSchema.set('toJSON', { virtuals: true });
module.exports = mongoose.model('TicketType', ticketSchema);
