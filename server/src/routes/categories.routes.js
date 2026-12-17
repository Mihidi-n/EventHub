// REFERENCE IMPLEMENTATION (Member 4 owns this file - extend/improve it).
// It shows the pattern every member should follow: router -> protect/authorize -> asyncHandler -> model.
const router = require('express').Router();
const { EventCategory, Event } = require('../models');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');

const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Add eventCount to each category (used by the admin table)
async function withCounts(cats) {
  const counts = await Event.aggregate([{ $group: { _id: '$category', n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  return cats.map((c) => ({ ...c.toJSON(), eventCount: map[String(c._id)] || 0 }));
}

// GET /api/categories            -> active categories (public)
// GET /api/categories?all=true   -> all categories (admin only)
router.get('/categories', optionalAuth, asyncHandler(async (req, res) => {
  const all = req.query.all === 'true' && req.user?.role === 'admin';
  const cats = await EventCategory.find(all ? {} : { isActive: true }).sort('name');
  res.json(await withCounts(cats));
}));

router.post('/categories', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  if (!name) throw new HttpError(400, 'Category name is required');
  const cat = await EventCategory.create({ name, description, slug: slugify(name) });
  res.status(201).json({ ...cat.toJSON(), eventCount: 0 });
}));

router.put('/categories/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const cat = await EventCategory.findByIdAndUpdate(req.params.id, { name: req.body.name, description: req.body.description }, { new: true, runValidators: true });
  if (!cat) throw new HttpError(404, 'Category not found');
  res.json((await withCounts([cat]))[0]);
}));

router.patch('/categories/:id/active', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const cat = await EventCategory.findByIdAndUpdate(req.params.id, { isActive: !!req.body.isActive }, { new: true });
  if (!cat) throw new HttpError(404, 'Category not found');
  res.json((await withCounts([cat]))[0]);
}));

// Only unused categories may be hard-deleted; otherwise deactivate
router.delete('/categories/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  if (await Event.exists({ category: req.params.id })) throw new HttpError(400, 'Category is used by events. Deactivate it instead.');
  await EventCategory.findByIdAndDelete(req.params.id);
  res.json({ deleted: true });
}));

module.exports = router;
