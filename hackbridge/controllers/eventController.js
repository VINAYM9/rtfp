const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { createNotification } = require('../utils/notificationHelper');

// ── @route  GET /api/events ───────────────────────
// ── @access Public
const getEvents = async (req, res) => {
  const { category, status, search, sort = '-createdAt', page = 1, limit = 12 } = req.query;

  const filter = { isApproved: true };
  if (category) filter.category = category;
  if (status)   filter.status = status;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { organizer: { $regex: search, $options: 'i' } },
      { tags: { $in: [new RegExp(search, 'i')] } }
    ];
  }

  const total = await Event.countDocuments(filter);
  const events = await Event.find(filter)
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(Number(limit))
    .select('-reviews');

  res.json({ success: true, count: events.length, total, pages: Math.ceil(total / limit), events });
};

// ── @route  GET /api/events/recommended ──────────
// ── @access Private (Student)
// Rule-based: match student interests/skills to event tags
const getRecommended = async (req, res) => {
  const user = req.user;
  const interestTags = [...(user.interests || []), ...(user.skills || [])];

  let events = [];

  if (interestTags.length > 0) {
    // Match event tags OR category to student interests
    events = await Event.find({
      isApproved: true,
      status: { $ne: 'closed' },
      $or: [
        { tags: { $in: interestTags.map(t => new RegExp(t, 'i')) } },
        { category: { $in: interestTags } }
      ]
    }).limit(6).select('-reviews');
  }

  // Fill up with latest events if not enough matches
  if (events.length < 6) {
    const ids = events.map(e => e._id);
    const extra = await Event.find({
      isApproved: true,
      status: { $ne: 'closed' },
      _id: { $nin: ids }
    }).sort('-createdAt').limit(6 - events.length).select('-reviews');
    events = [...events, ...extra];
  }

  res.json({ success: true, events });
};

// ── @route  GET /api/events/:id ───────────────────
const getEventById = async (req, res) => {
  const event = await Event.findById(req.params.id).populate('postedBy', 'firstName lastName email');
  if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
  res.json({ success: true, event });
};

// ── @route  POST /api/events ──────────────────────
// ── @access Admin | Organizer
const createEvent = async (req, res) => {
  const event = await Event.create({ ...req.body, postedBy: req.user._id });

  // Notify all students whose interests match
  if (event.tags?.length) {
    const { notifyMatchingStudents } = require('../utils/notificationHelper');
    notifyMatchingStudents(event).catch(console.error);
  }

  res.status(201).json({ success: true, event });
};

// ── @route  PUT /api/events/:id ───────────────────
// ── @access Admin | Event Creator
const updateEvent = async (req, res) => {
  let event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

  // Only admin or the creator can edit
  if (req.user.role !== 'admin' && event.postedBy?.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Not authorized to edit this event' });
  }

  event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  res.json({ success: true, event });
};

// ── @route  DELETE /api/events/:id ───────────────
// ── @access Admin only
const deleteEvent = async (req, res) => {
  const event = await Event.findByIdAndDelete(req.params.id);
  if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
  res.json({ success: true, message: 'Event deleted' });
};

// ── @route  POST /api/events/:id/review ──────────
// ── @access Student (must have attended)
const addReview = async (req, res) => {
  const { uxRating, difficulty, judgingQuality, comment } = req.body;
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

  // Check student attended
  const reg = await Registration.findOne({ event: event._id, student: req.user._id, status: 'attended' });
  if (!reg) return res.status(403).json({ success: false, message: 'You can only review events you attended' });

  // Remove existing review
  event.reviews = event.reviews.filter(r => r.user?.toString() !== req.user._id.toString());
  event.reviews.push({ user: req.user._id, uxRating, difficulty, judgingQuality, comment });
  event.computeAvgRating();
  await event.save();

  res.json({ success: true, message: 'Review submitted', avgRating: event.avgRating });
};

module.exports = { getEvents, getRecommended, getEventById, createEvent, updateEvent, deleteEvent, addReview };
