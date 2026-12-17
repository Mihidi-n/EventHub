const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true, select: false }, // NEVER store/return plain passwords
    role: { type: String, enum: ['attendee', 'organiser', 'admin'], default: 'attendee' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);
userSchema.set('toJSON', { transform: (_d, ret) => { delete ret.passwordHash; delete ret.__v; return ret; } });
module.exports = mongoose.model('User', userSchema);
