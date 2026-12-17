const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    totalQuantity: { type: Number, required: true, min: 1 },
    availableQuantity: { type: Number, required: true, min: 0 }, // backend is the source of truth - update atomically ($inc with a $gte filter)
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
// soldQuantity is derived: totalQuantity - availableQuantity
ticketSchema.virtual('soldQuantity').get(function () { return this.totalQuantity - this.availableQuantity; });
ticketSchema.set('toJSON', { virtuals: true });
module.exports = mongoose.model('TicketType', ticketSchema);
