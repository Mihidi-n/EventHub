const mongoose = require('mongoose');

const businessSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true }, // one business per organiser
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    contactEmail: { type: String, lowercase: true, trim: true },
    contactNumber: { type: String, trim: true },
    address: { type: String, trim: true },
    logoUrl: { type: String },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    rejectionReason: { type: String, default: '' },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
module.exports = mongoose.model('Business', businessSchema);
