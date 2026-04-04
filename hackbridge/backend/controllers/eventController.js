const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { Notification } = require('../models/Other');
const User = require('../models/User');
const { sendMail } = require('../utils/mailer');

// ── @route  GET /api/events ──────────────────────────
// Query: ?category=AI/ML&status=open&search=techspark&page=1&limit=12
exports.getEvents = async (req, res, next) => {
  try {
    const { category, status, search, page = 1, limit = 12 } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (status)   filter.status = status;
    if (search)   filter.$text = { $search: search };

    const total = await Event.countDocuments(filter);
    const events = await Event.find(filter)
      .populate('organizer', 'firstName lastName organization')
      .sort({ registrationDeadline: 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({ success: true, count: events.length, total, pages: Math.ceil(total / limit), events });
  } catch (err) { next(err); }
};

// ── @route  GET /api/events/recommended ─────────────
// Smart recommendation: match student interests to event tags
exports.getRecommended = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const interests = user.interests || [];
    const skills = user.skills || [];
    const combined = [...new Set([...interests, ...skills])];

    let events;
    if (combined.length > 0) {
      // Match by tags or category
      events = await Event.find({
        $and: [
          { status: { $in: ['open', 'closing_soon'] } },
          { $or: [
            { tags: { $in: combined } },
            { category: { $in: combined } }
          ]}
        ]
      })
      .populate('organizer', 'firstName lastName organization')
      .sort({ registrationDeadline: 1 })
      .limit(6);
    }

    // Fallback: if no interests or no matches, show latest open events
    if (!events || events.length < 3) {
      events = await Event.find({ status: { $in: ['open', 'closing_soon'] } })
        .populate('organizer', 'firstName lastName organization')
        .sort({ createdAt: -1 })
        .limit(6);
    }

    res.json({ success: true, events });
  } catch (err) { next(err); }
};

// ── @route  GET /api/events/:id ──────────────────────
exports.getEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organizer', 'firstName lastName organization designation email');
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    // If student is logged in, check if already registered
    let registered = false;
    if (req.user) {
      registered = !!(await Registration.findOne({ student: req.user.id, event: event._id }));
    }

    res.json({ success: true, event, registered });
  } catch (err) { next(err); }
};

// ── @route  POST /api/events ─────────────────────────
// Organizer or Admin only
exports.createEvent = async (req, res, next) => {
  try {
    req.body.organizer = req.user.id;
    req.body.orgName = req.user.organization || `${req.user.firstName} ${req.user.lastName}`;

    const event = await Event.create(req.body);

    // Notify all students whose interests match
    const matchingStudents = await User.find({
      role: 'student',
      $or: [
        { interests: { $in: event.tags } },
        { interests: event.category },
        { skills: { $in: event.tags } }
      ]
    }).select('_id email firstName');

    const notifications = matchingStudents.map(s => ({
      recipient: s._id,
      type: 'new_event',
      title: `New event matching your skills: ${event.title}`,
      message: `${event.orgName} posted a new ${event.category} hackathon. Registration closes in ${event.daysRemaining} days. Prize: ${event.prizePool || 'Certificates'}.`,
      link: `/events/${event._id}`,
      metadata: { eventId: event._id }
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    res.status(201).json({ success: true, event });
  } catch (err) { next(err); }
};

// ── @route  PUT /api/events/:id ──────────────────────
exports.updateEvent = async (req, res, next) => {
  try {
    let event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    // Only organizer who created it or admin can update
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this event' });
    }

    event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.json({ success: true, event });
  } catch (err) { next(err); }
};

// ── @route  DELETE /api/events/:id ───────────────────
exports.deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await event.deleteOne();
    await Registration.deleteMany({ event: event._id });
    res.json({ success: true, message: 'Event deleted successfully' });
  } catch (err) { next(err); }
};

// ── @route  POST /api/events/:id/review ─────────────
exports.reviewEvent = async (req, res, next) => {
  try {
    const reg = await Registration.findOne({ student: req.user.id, event: req.params.id });
    if (!reg) return res.status(404).json({ success: false, message: 'You did not register for this event' });
    if (reg.attendance !== 'attended') {
      return res.status(400).json({ success: false, message: 'You can only review events you attended' });
    }

    const { uxRating, difficultyRating, judgingRating, comment } = req.body;
    reg.review = { uxRating, difficultyRating, judgingRating, comment, submittedAt: new Date() };
    await reg.save();

    // Recalculate event average rating
    const reviews = await Registration.find({ event: req.params.id, 'review.uxRating': { $exists: true } });
    const avgRating = reviews.reduce((sum, r) => {
      return sum + ((r.review.uxRating + r.review.difficultyRating + r.review.judgingRating) / 3);
    }, 0) / reviews.length;

    await Event.findByIdAndUpdate(req.params.id, { avgRating: +avgRating.toFixed(1), totalReviews: reviews.length });

    res.json({ success: true, message: 'Review submitted', review: reg.review });
  } catch (err) { next(err); }
};
