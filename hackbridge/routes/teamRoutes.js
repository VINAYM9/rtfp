const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const TeamRequest = require('../models/TeamRequest');

// Get all open team requests (with optional skill filter)
router.get('/', protect, async (req, res) => {
  const { skill } = req.query;
  const filter = { status: 'open' };
  if (skill) filter.skillNeeded = { $regex: skill, $options: 'i' };
  const teams = await TeamRequest.find(filter)
    .populate('postedBy', 'firstName lastName rollNumber department skills')
    .populate('event', 'title category')
    .sort('-createdAt');
  res.json({ success: true, teams });
});

// Post a team request
router.post('/', protect, async (req, res) => {
  const team = await TeamRequest.create({ ...req.body, postedBy: req.user._id });
  res.status(201).json({ success: true, team });
});

// Apply to join a team
router.post('/:id/apply', protect, async (req, res) => {
  const team = await TeamRequest.findById(req.params.id);
  if (!team) return res.status(404).json({ success: false, message: 'Team request not found' });

  const alreadyApplied = team.applicants.find(a => a.user?.toString() === req.user._id.toString());
  if (alreadyApplied) return res.status(400).json({ success: false, message: 'Already applied' });

  team.applicants.push({ user: req.user._id, message: req.body.message });
  await team.save();
  res.json({ success: true, message: 'Application sent!' });
});

// Accept/reject applicant (team poster only)
router.put('/:id/applicants/:userId', protect, async (req, res) => {
  const team = await TeamRequest.findById(req.params.id);
  if (!team) return res.status(404).json({ success: false, message: 'Not found' });
  if (team.postedBy.toString() !== req.user._id.toString())
    return res.status(403).json({ success: false, message: 'Not authorized' });

  const applicant = team.applicants.find(a => a.user?.toString() === req.params.userId);
  if (!applicant) return res.status(404).json({ success: false, message: 'Applicant not found' });

  applicant.status = req.body.status; // 'accepted' or 'rejected'
  if (req.body.status === 'accepted') {
    team.spotsNeeded -= 1;
    if (team.spotsNeeded <= 0) team.status = 'filled';
  }
  await team.save();
  res.json({ success: true, team });
});

module.exports = router;
