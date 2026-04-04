const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const User = require('../models/User');
const Certificate = require('../models/Certificate');
const Registration = require('../models/Registration');

// Update my profile
router.put('/profile', protect, async (req, res) => {
  const allowed = ['firstName','lastName','bio','skills','interests','githubUrl','linkedinUrl','section','year'];
  const updates = {};
  allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
  res.json({ success: true, user });
});

// Get my full portfolio (verified certs + registrations)
router.get('/portfolio', protect, async (req, res) => {
  const [certs, registrations, user] = await Promise.all([
    Certificate.find({ student: req.user._id }).populate('event', 'title category').sort('-createdAt'),
    Registration.find({ student: req.user._id }).populate('event', 'title category organizer eventStartDate').sort('-confirmedAt'),
    User.findById(req.user._id)
  ]);
  res.json({ success: true, user, certificates: certs, registrations });
});

// Admin: get any user
router.get('/:id', protect, adminOnly, async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, user });
});

module.exports = router;
