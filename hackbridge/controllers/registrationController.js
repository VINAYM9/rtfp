const Registration = require('../models/Registration');
const Event = require('../models/Event');
const { sendRegistrationConfirmEmail } = require('../utils/mailer');
const { createNotification } = require('../utils/notificationHelper');

// ── @route  POST /api/registrations ──────────────
// ── @access Student
const registerForEvent = async (req, res) => {
  const { eventId, teamName, teamMembers, skillTrack } = req.body;

  const event = await Event.findById(eventId);
  if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
  if (event.status === 'closed') return res.status(400).json({ success: false, message: 'Registrations are closed' });

  // Check deadline
  if (new Date() > new Date(event.registrationDeadline)) {
    return res.status(400).json({ success: false, message: 'Registration deadline has passed' });
  }

  const exists = await Registration.findOne({ event: eventId, student: req.user._id });
  if (exists) return res.status(400).json({ success: false, message: 'Already registered for this event' });

  const registration = await Registration.create({
    event: eventId,
    student: req.user._id,
    teamName, teamMembers, skillTrack
  });

  // Update event counter
  await Event.findByIdAndUpdate(eventId, { $inc: { registrationCount: 1 } });
  // Update student stats
  const User = require('../models/User');
  await User.findByIdAndUpdate(req.user._id, { $inc: { 'stats.totalRegistrations': 1 } });

  // Send confirmation email (non-blocking)
  sendRegistrationConfirmEmail(req.user, event).catch(console.error);

  await createNotification(req.user._id, 'event_registered',
    'Registration Confirmed ⚡',
    `You are registered for "${event.title}". A confirmation email has been sent.`
  );

  res.status(201).json({ success: true, message: 'Successfully registered! Confirmation email sent.', registration });
};

// ── @route  GET /api/registrations/my ────────────
// ── @access Student
const getMyRegistrations = async (req, res) => {
  const regs = await Registration.find({ student: req.user._id })
    .populate('event', 'title category organizer registrationDeadline eventStartDate prize bannerEmoji status')
    .sort('-confirmedAt');
  res.json({ success: true, registrations: regs });
};

// ── @route  DELETE /api/registrations/:id ────────
// ── @access Student (within deadline)
const cancelRegistration = async (req, res) => {
  const reg = await Registration.findById(req.params.id).populate('event');
  if (!reg) return res.status(404).json({ success: false, message: 'Registration not found' });
  if (reg.student.toString() !== req.user._id.toString())
    return res.status(403).json({ success: false, message: 'Not your registration' });

  if (new Date() > new Date(reg.event?.registrationDeadline))
    return res.status(400).json({ success: false, message: 'Cannot cancel after deadline' });

  await reg.deleteOne();
  await Event.findByIdAndUpdate(reg.event._id, { $inc: { registrationCount: -1 } });

  res.json({ success: true, message: 'Registration cancelled' });
};

// ── @route  GET /api/registrations/event/:eventId ─
// ── @access Admin | Organizer
const getEventRegistrations = async (req, res) => {
  const regs = await Registration.find({ event: req.params.eventId })
    .populate('student', 'firstName lastName rollNumber department email')
    .sort('-confirmedAt');
  res.json({ success: true, count: regs.length, registrations: regs });
};

module.exports = { registerForEvent, getMyRegistrations, cancelRegistration, getEventRegistrations };
