// ── routes/teams.js ──────────────────────────────────
const express = require('express');
const teamRouter = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { TeamRequest } = require('../models/Other');

teamRouter.get('/', protect, async (req, res) => {
  const { skill, page = 1, limit = 12 } = req.query;
  const filter = { status: 'open' };
  if (skill) filter.skillNeeded = new RegExp(skill, 'i');
  const total = await TeamRequest.countDocuments(filter);
  const requests = await TeamRequest.find(filter)
    .populate('poster', 'firstName lastName rollNumber department skills')
    .sort({ createdAt: -1 }).skip((page-1)*limit).limit(+limit);
  res.json({ success: true, total, requests });
});

teamRouter.post('/', protect, authorize('student'), async (req, res) => {
  const request = await TeamRequest.create({ ...req.body, poster: req.user.id });
  res.status(201).json({ success: true, request });
});

teamRouter.post('/:id/apply', protect, authorize('student'), async (req, res) => {
  const request = await TeamRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
  if (request.applicants.includes(req.user.id)) {
    return res.status(400).json({ success: false, message: 'Already applied' });
  }
  request.applicants.push(req.user.id);
  await request.save();
  res.json({ success: true, message: 'Application sent!' });
});

teamRouter.delete('/:id', protect, async (req, res) => {
  const request = await TeamRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ success: false, message: 'Not found' });
  if (request.poster.toString() !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }
  await request.deleteOne();
  res.json({ success: true, message: 'Team request removed' });
});

module.exports = teamRouter;
