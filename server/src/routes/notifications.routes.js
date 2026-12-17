// Member 7 - Notification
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

// TODO: My notifications newest first.
router.get('/notifications/mine', protect, asyncHandler(notImplemented));

// TODO: Mark all mine as read. Declare BEFORE /notifications/:id/read.
router.patch('/notifications/read-all', protect, asyncHandler(notImplemented));

// TODO: Mark one as read (must be mine).
router.patch('/notifications/:id/read', protect, asyncHandler(notImplemented));

// TODO: Delete (mine; admins may delete any via /admin).
router.delete('/notifications/:id', protect, asyncHandler(notImplemented));

// TODO: All notifications with recipient populated {fullName}.
router.get('/admin/notifications', protect, authorize("admin"), asyncHandler(notImplemented));

module.exports = router;
