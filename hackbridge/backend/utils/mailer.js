const nodemailer = require('nodemailer');
const Registration = require('../models/Registration');
const { Notification } = require('../models/Other');
const User = require('../models/User');

// ── Transporter ──────────────────────────────────────
const createTransporter = () => nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ── Core send function ───────────────────────────────
exports.sendMail = async ({ to, subject, html, text }) => {
  try {
    if (process.env.NODE_ENV === 'development') {
      // In dev, just log instead of actually sending
      console.log(`📧 [DEV MAIL] To: ${to} | Subject: ${subject}`);
      return { messageId: 'dev-mode' };
    }
    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to, subject, html, text,
    });
    console.log(`✅ Email sent: ${info.messageId}`);
    return info;
  } catch (err) {
    console.error('❌ Email failed:', err.message);
    // Don't throw — email failure shouldn't crash the request
  }
};

// ── Deadline reminder cron job ───────────────────────
// Called daily at 8 AM by cron in server.js
exports.checkDeadlines = async () => {
  try {
    const now = new Date();
    const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Find regs where cert deadline is within 48 hours and cert not yet uploaded
    const upcoming = await Registration.find({
      certificateDeadline: { $gte: now, $lte: in48h },
      certificateStatus: 'not_uploaded',
      attendance: { $ne: 'absent' }
    })
    .populate('student', 'firstName lastName email _id')
    .populate('event', 'title');

    console.log(`⏰ Found ${upcoming.length} upcoming deadlines`);

    for (const reg of upcoming) {
      const hoursLeft = Math.ceil((reg.certificateDeadline - now) / (1000 * 60 * 60));

      // Notification
      await Notification.create({
        recipient: reg.student._id,
        type: 'deadline_reminder',
        title: `⚠️ Certificate Deadline in ${hoursLeft} hours — ${reg.event.title}`,
        message: `Upload your participation certificate before ${reg.certificateDeadline.toDateString()} to avoid Incomplete status.`,
        metadata: { registrationId: reg._id }
      });

      // Email
      await exports.sendMail({
        to: reg.student.email,
        subject: `⚠️ Urgent: Certificate Upload Deadline in ${hoursLeft}h — ${reg.event.title}`,
        html: `
          <h2>⚠️ Certificate Upload Deadline Approaching</h2>
          <p>Hi <strong>${reg.student.firstName}</strong>,</p>
          <p>Your certificate upload deadline for <strong>${reg.event.title}</strong> is in <strong>${hoursLeft} hours</strong>.</p>
          <p><strong>Deadline: ${reg.certificateDeadline.toDateString()}</strong></p>
          <p>If you do not upload your certificate before the deadline, your attendance will be marked as <strong>Incomplete</strong> and you will not receive credit for this event.</p>
          <p><a href="${process.env.CLIENT_URL}/portfolio/upload/${reg._id}" style="background:#FF5C00;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;">Upload Certificate Now →</a></p>
          <br><p>— HackBridge, CVR College of Engineering</p>
        `
      });
    }

    // Mark as incomplete for passed deadlines
    const overdue = await Registration.find({
      certificateDeadline: { $lt: now },
      certificateStatus: 'not_uploaded',
      attendance: 'registered'
    }).populate('student', '_id firstName email').populate('event', 'title');

    for (const reg of overdue) {
      reg.attendance = 'incomplete';
      await reg.save();

      await Notification.create({
        recipient: reg.student._id,
        type: 'deadline_reminder',
        title: `❌ Marked Incomplete — ${reg.event.title}`,
        message: 'Certificate upload deadline has passed. Your attendance for this event is marked as Incomplete.',
      });
    }

    if (overdue.length > 0) {
      console.log(`⚠️ Marked ${overdue.length} registrations as Incomplete`);
    }
  } catch (err) {
    console.error('❌ Deadline check failed:', err.message);
  }
};
