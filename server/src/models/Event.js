const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'EventCategory', required: true, index: true },
    title: { type: String, required: true, trim: true },
    shortDescription: { type: String, trim: true },
    description: { type: String, required: true },
    date: { type: String, required: true, index: true },      // 'YYYY-MM-DD' (matches the frontend date input)
    startTime: { type: String, required: true },              // 'HH:mm'
    endTime: { type: String, required: true },
    location: { type: String, required: true, trim: true },
    imageUrl: { type: String, default: '/images/categories/music.svg' },
    status: { type: String, enum: ['draft', 'published', 'unpublished', 'cancelled', 'completed'], default: 'draft', index: true },
    featured: { type: Boolean, default: false },
    popular: { type: Boolean, default: false },
  },
  { timestamps: true }
);
eventSchema.index({ title: 'text', location: 'text', shortDescription: 'text' }); // powers keyword search
module.exports = mongoose.model('Event', eventSchema);
