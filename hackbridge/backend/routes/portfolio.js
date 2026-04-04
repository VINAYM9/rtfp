// ── routes/portfolio.js ───────────────────────────────
const express = require('express');
const portfolioRouter = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Registration = require('../models/Registration');
const User = require('../models/User');

// Get own full portfolio
portfolioRouter.get('/me', protect, authorize('student'), async (req, res) => {
  const user = await User.findById(req.user.id);
  const registrations = await Registration.find({
    student: req.user.id,
    certificateStatus: { $in: ['approved', 'pending_review', 'rejected'] }
  }).populate('event', 'title category orgName eventStartDate bannerEmoji prizePool');

  const portfolio = {
    student: user,
    verified:  registrations.filter(r => r.certificateStatus === 'approved'),
    pending:   registrations.filter(r => r.certificateStatus === 'pending_review'),
    rejected:  registrations.filter(r => r.certificateStatus === 'rejected'),
    stats: user.stats,
  };
  res.json({ success: true, portfolio });
});

// Get any student's public portfolio (admin or self)
portfolioRouter.get('/:studentId', protect, async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const isSelf  = req.user.id === req.params.studentId;
  if (!isAdmin && !isSelf) {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }
  const user = await User.findById(req.params.studentId).select('-password');
  const regs  = await Registration.find({
    student: req.params.studentId, certificateStatus: 'approved'
  }).populate('event', 'title category orgName eventStartDate prizePool');
  res.json({ success: true, student: user, achievements: regs });
});

module.exports = portfolioRouter;
