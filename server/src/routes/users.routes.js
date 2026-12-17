// Member 1 - User
// Implement every endpoint below (see docs/API_CONTRACT.md for request/response shapes).
// Delete the notImplemented() placeholders as you go. Use routes/categories.routes.js as a pattern.
const router = require('express').Router();
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const models = require('../models');
const notify = require('../utils/notify');
const { emitToAll, emitToRole, emitToUser } = require('../sockets');

const notImplemented = (_req, _res) => { throw new HttpError(501, 'Not implemented yet - see TODO in this route file'); };

// TODO: Update own profile {fullName,email,phone}. Return the updated user.
router.put('/users/me', protect, asyncHandler(notImplemented));

// TODO: List all users (supports ?search&role&status later).
router.get('/admin/users', protect, authorize("admin"), asyncHandler(notImplemented));

// TODO: Body {status:"active"|"inactive"}. Deactivate instead of deleting.
router.patch('/admin/users/:id/status', protect, authorize("admin"), asyncHandler(notImplemented));

// TODO: Admin edits fullName/phone.
router.put('/admin/users/:id', protect, authorize("admin"), asyncHandler(notImplemented));

module.exports = router;
