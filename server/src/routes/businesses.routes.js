// Member 2 - Business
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

// TODO: Return my Business or null.
router.get('/businesses/me', protect, authorize("organiser"), asyncHandler(notImplemented));

// TODO: Create/update my Business. Body has {name,description,contactEmail,contactNumber,address,logoUrl?,submit?}. submit=true (or resubmitting after rejection) sets status "pending" and notifies admins (use utils/notify + emitToRole).
router.put('/businesses/me', protect, authorize("organiser"), asyncHandler(notImplemented));

// TODO: List all businesses with owner populated (fullName,email).
router.get('/admin/businesses', protect, authorize("admin"), asyncHandler(notImplemented));

// TODO: Set status "approved"; notify the owner.
router.patch('/admin/businesses/:id/approve', protect, authorize("admin"), asyncHandler(notImplemented));

// TODO: Body {reason}. Set "rejected" + rejectionReason; notify the owner.
router.patch('/admin/businesses/:id/reject', protect, authorize("admin"), asyncHandler(notImplemented));

module.exports = router;
