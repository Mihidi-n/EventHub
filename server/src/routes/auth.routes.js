const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const { User } = require('../models');
const { protect } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { signToken } = require('../utils/token');

// Slow down brute-force attempts on login/register
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false });

const strongPassword = (p) => typeof p === 'string' && p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
const session = (user) => ({ token: signToken(user), user });

// Shared registration logic. role = 'attendee' | 'organiser' (role is NEVER taken from the request body)
const register = (role) => asyncHandler(async (req, res) => {
  const { fullName, email, phone, password } = req.body;
  if (!fullName || !email || !password) throw new HttpError(400, 'Name, email and password are required');
  if (!strongPassword(password)) throw new HttpError(400, 'Password must be at least 8 characters with a letter and a number');
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ fullName, email, phone, passwordHash, role });
  res.status(201).json(session(user));
});

// Shared login logic. wantRole keeps the three portals separate
const login = (wantRole, wrongRoleMsg) => asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || '').toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash))) throw new HttpError(401, 'Invalid email or password');
  if (user.status !== 'active') throw new HttpError(403, 'This account has been deactivated. Contact support.');
  if (user.role !== wantRole) throw new HttpError(403, wrongRoleMsg[user.role] || 'Wrong login page for this account');
  res.json(session(user));
});

router.post('/auth/register', limiter, register('attendee'));
router.post('/auth/business/register', limiter, register('organiser'));
router.post('/auth/login', limiter, login('attendee', { organiser: 'This is a business account. Please use EventHub for Business to log in.', admin: 'Administrators log in from the admin portal.' }));
router.post('/auth/business/login', limiter, login('organiser', { attendee: 'This is an attendee account. Please use the normal Login.', admin: 'Administrators log in from the admin portal.' }));
router.post('/auth/admin/login', limiter, login('admin', {}));
router.get('/auth/me', protect, (req, res) => res.json(req.user));

module.exports = router;
