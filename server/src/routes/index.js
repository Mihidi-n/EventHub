const router = require('express').Router();

// Each router defines its own full paths (e.g. '/events/:id', '/admin/users'), so everything mounts at /api.
router.use(require('./auth.routes'));
router.use(require('./users.routes'));
router.use(require('./businesses.routes'));
router.use(require('./categories.routes'));
router.use(require('./events.routes'));
router.use(require('./tickets.routes'));
router.use(require('./bookings.routes'));
router.use(require('./notifications.routes'));

module.exports = router;
