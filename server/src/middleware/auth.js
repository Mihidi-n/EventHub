const HttpError = require('../utils/httpError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/token');
const User = require('../models/User');

// Reads "Authorization: Bearer <token>", loads the user, and attaches it as req.user
const load = async (req) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return null;
  let payload;
  try { payload = verifyToken(h.slice(7)); } catch { throw new HttpError(401, 'Session expired. Please log in again.'); }
  const user = await User.findById(payload.id);
  if (!user) throw new HttpError(401, 'Account no longer exists');
  if (user.status !== 'active') throw new HttpError(403, 'This account has been deactivated');
  return user;
};

// Must be logged in
exports.protect = asyncHandler(async (req, _res, next) => {
  const user = await load(req);
  if (!user) throw new HttpError(401, 'Please log in first');
  req.user = user; next();
});

// Logged in is optional (e.g. public event list that shows more to admins)
exports.optionalAuth = asyncHandler(async (req, _res, next) => { req.user = await load(req); next(); });

// Role check: router.post('/x', protect, authorize('organiser'), handler)
// THIS is the real security boundary - the React route guards are only for UX.
exports.authorize = (...roles) => (req, _res, next) => (roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'You do not have permission to do that')));
