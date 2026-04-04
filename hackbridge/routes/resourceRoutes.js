// ─── routes/resourceRoutes.js ─────────────────────
const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const Resource = require('../models/Resource');

router.get('/', async (req, res) => {
  const resources = await Resource.find({ isApproved: true })
    .populate('addedBy', 'firstName lastName')
    .sort('-createdAt');
  res.json({ success: true, resources });
});

router.post('/', protect, async (req, res) => {
  const resource = await Resource.create({ ...req.body, addedBy: req.user._id });
  res.status(201).json({ success: true, resource });
});

router.put('/:id/approve', protect, adminOnly, async (req, res) => {
  const resource = await Resource.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
  res.json({ success: true, resource });
});

module.exports = router;
