const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { Resource } = require('../models/Other');

router.get('/', protect, async (req, res) => {
  const resources = await Resource.find()
    .populate('addedBy', 'firstName lastName')
    .sort({ createdAt: -1 });
  res.json({ success: true, resources });
});

router.post('/', protect, async (req, res) => {
  const resource = await Resource.create({ ...req.body, addedBy: req.user.id });
  res.status(201).json({ success: true, resource });
});

// Admin verifies a resource / GitHub project
router.put('/:id/verify', protect, authorize('admin'), async (req, res) => {
  const resource = await Resource.findByIdAndUpdate(
    req.params.id, { isAdminVerified: true }, { new: true }
  );
  res.json({ success: true, resource });
});

router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  await Resource.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Resource deleted' });
});

module.exports = router;
