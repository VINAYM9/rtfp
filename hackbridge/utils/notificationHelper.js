const Notification = require('../models/Notification');
const User = require('../models/User');

// ── Create a single notification ─────────────────
const createNotification = async (userId, type, title, message, link = '') => {
  try {
    await Notification.create({ recipient: userId, type, title, message, link });
  } catch (err) {
    console.error('Notification error:', err.message);
  }
};

// ── Notify students whose interests match a new event ─
const notifyMatchingStudents = async (event) => {
  try {
    const eventTags = [...(event.tags || []), event.category];

    // Find students with matching interests/skills
    const students = await User.find({
      role: 'student',
      isActive: true,
      $or: [
        { interests: { $in: eventTags.map(t => new RegExp(t, 'i')) } },
        { skills: { $in: eventTags.map(t => new RegExp(t, 'i')) } }
      ]
    }).select('_id');

    if (!students.length) return;

    const notifications = students.map(s => ({
      recipient: s._id,
      type: 'new_event_match',
      title: '🎯 New Event Matching Your Skills',
      message: `"${event.title}" by ${event.organizer} matches your interests. Registration closes on ${new Date(event.registrationDeadline).toLocaleDateString('en-IN')}.`,
      link: `/events/${event._id}`
    }));

    await Notification.insertMany(notifications);
    console.log(`[NOTIF] Notified ${students.length} students about "${event.title}"`);
  } catch (err) {
    console.error('notifyMatchingStudents error:', err.message);
  }
};

// ── Certificate deadline checker (run via cron/scheduler) ─
const checkCertDeadlines = async () => {
  const Registration = require('../models/Registration');
  const { sendDeadlineReminderEmail } = require('./mailer');

  const now = new Date();
  const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  // Find registrations where certDeadline is within 48h and cert NOT uploaded
  const urgentRegs = await Registration.find({
    certificateUploaded: false,
    certDeadline: { $gt: now, $lte: in48h },
    status: { $in: ['registered', 'attended'] }
  }).populate('student').populate('event', 'title');

  for (const reg of urgentRegs) {
    const hoursLeft = Math.round((new Date(reg.certDeadline) - now) / (1000 * 60 * 60));
    await createNotification(
      reg.student._id, 'cert_deadline',
      `⚠️ Certificate Deadline in ${hoursLeft}h`,
      `Upload your certificate for "${reg.event?.title}" within ${hoursLeft} hours to avoid Incomplete status.`,
      '/portfolio'
    );
    sendDeadlineReminderEmail(reg.student, reg.event, hoursLeft).catch(console.error);
  }

  // Auto-mark incomplete after deadline
  const overdueRegs = await Registration.find({
    certificateUploaded: false,
    certDeadline: { $lt: now },
    status: { $ne: 'incomplete' }
  });
  if (overdueRegs.length) {
    await Registration.updateMany(
      { _id: { $in: overdueRegs.map(r => r._id) } },
      { status: 'incomplete' }
    );
    console.log(`[CRON] Marked ${overdueRegs.length} registrations as incomplete`);
  }
};

module.exports = { createNotification, notifyMatchingStudents, checkCertDeadlines };
