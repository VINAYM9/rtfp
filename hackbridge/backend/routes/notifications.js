const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { Notification } = require('../models/Other');

// Get my notifications
router.get('/', protect, async (req, res) => {
  const notifs = await Notification.find({ recipient: req.user.id })
    .sort({ createdAt: -1 }).limit(50);
  const unread = await Notification.countDocuments({ recipient: req.user.id, isRead: false });
  res.json({ success: true, notifications: notifs, unread });
});

// Mark one as read
router.put('/:id/read', protect, async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user.id }, { isRead: true }
  );
  res.json({ success: true });
});

// Mark all as read
router.put('/mark-all-read', protect, async (req, res) => {
  await Notification.updateMany({ recipient: req.user.id, isRead: false }, { isRead: true });
  res.json({ success: true, message: 'All notifications marked as read' });
});

module.exports = router;
