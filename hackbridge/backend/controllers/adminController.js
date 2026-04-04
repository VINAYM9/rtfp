const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { HallOfFame, Notification, Resource } = require('../models/Other');
const { sendMail } = require('../utils/mailer');

// ── @route  GET /api/admin/dashboard ─────────────────
exports.getDashboard = async (req, res, next) => {
  try {
    const [
      totalStudents, totalEvents, pendingAudits, totalVerified,
      githubRequests, activeEvents, recentAudits
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Event.countDocuments(),
      Registration.countDocuments({ certificateStatus: 'pending_review' }),
      Registration.countDocuments({ certificateStatus: 'approved' }),
      Resource.countDocuments({ isAdminVerified: false, type: 'github' }),
      Event.countDocuments({ status: { $in: ['open','closing_soon'] } }),
      Registration.find({ certificateStatus: 'pending_review' })
        .populate('student', 'firstName lastName rollNumber department')
        .populate('event', 'title category')
        .sort({ certificateUploadedAt: 1 })
        .limit(5)
    ]);

    res.json({
      success: true,
      stats: { totalStudents, totalEvents, pendingAudits, totalVerified, githubRequests, activeEvents },
      recentAudits
    });
  } catch (err) { next(err); }
};

// ── @route  GET /api/admin/analytics ─────────────────
exports.getAnalytics = async (req, res, next) => {
  try {
    // Participation by department
    const deptStats = await User.aggregate([
      { $match: { role: 'student' } },
      { $group: { _id: '$department', count: { $sum: 1 }, avgWins: { $avg: '$stats.hackathonWins' } } },
      { $sort: { count: -1 } }
    ]);

    // Skill domain distribution from events
    const skillDist = await Event.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 }, totalRegs: { $sum: '$totalRegistrations' } } },
      { $sort: { totalRegs: -1 } }
    ]);

    // Monthly registrations trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyTrend = await Registration.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      { $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        count: { $sum: 1 }
      }},
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Top performing students
    const topStudents = await User.find({ role: 'student' })
      .select('firstName lastName rollNumber department stats')
      .sort({ 'stats.verifiedCerts': -1 })
      .limit(10);

    // Certificate approval rate
    const [approved, rejected, pending] = await Promise.all([
      Registration.countDocuments({ certificateStatus: 'approved' }),
      Registration.countDocuments({ certificateStatus: 'rejected' }),
      Registration.countDocuments({ certificateStatus: 'pending_review' }),
    ]);

    res.json({
      success: true,
      deptStats, skillDist, monthlyTrend, topStudents,
      certStats: { approved, rejected, pending, total: approved + rejected + pending }
    });
  } catch (err) { next(err); }
};

// ── @route  GET /api/admin/students ──────────────────
exports.getAllStudents = async (req, res, next) => {
  try {
    const { department, search, page = 1, limit = 20 } = req.query;
    const filter = { role: 'student' };
    if (department) filter.department = department;
    if (search) {
      filter.$or = [
        { firstName: new RegExp(search, 'i') },
        { lastName:  new RegExp(search, 'i') },
        { rollNumber: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') }
      ];
    }

    const total = await User.countDocuments(filter);
    const students = await User.find(filter)
      .select('-password')
      .sort({ 'stats.verifiedCerts': -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({ success: true, count: students.length, total, students });
  } catch (err) { next(err); }
};

// ── @route  GET /api/admin/students/:id ──────────────
exports.getStudentDetail = async (req, res, next) => {
  try {
    const student = await User.findById(req.params.id).select('-password');
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    const registrations = await Registration.find({ student: req.params.id })
      .populate('event', 'title category eventStartDate');

    res.json({ success: true, student, registrations });
  } catch (err) { next(err); }
};

// ── @route  POST /api/admin/hall-of-fame ─────────────
exports.addToHallOfFame = async (req, res, next) => {
  try {
    req.body.addedBy = req.user.id;
    const entry = await HallOfFame.create(req.body);

    // Notify team members
    if (req.body.team && req.body.team.length > 0) {
      const notifs = req.body.team.map(userId => ({
        recipient: userId,
        type: 'github_approved',
        title: '🌟 Your project was added to the Hall of Fame!',
        message: `Congratulations! Your project "${entry.title}" has been selected for the CVR HackBridge Hall of Fame by Admin.`,
      }));
      await Notification.insertMany(notifs);
    }

    res.status(201).json({ success: true, entry });
  } catch (err) { next(err); }
};

// ── @route  GET /api/admin/hall-of-fame ──────────────
exports.getHallOfFame = async (req, res, next) => {
  try {
    const entries = await HallOfFame.find()
      .populate('team', 'firstName lastName rollNumber department')
      .sort({ createdAt: -1 });
    res.json({ success: true, entries });
  } catch (err) { next(err); }
};

// ── @route  GET /api/admin/review-analysis ───────────
exports.getReviewAnalysis = async (req, res, next) => {
  try {
    const reviews = await Registration.aggregate([
      { $match: { 'review.uxRating': { $exists: true } } },
      { $lookup: { from: 'events', localField: 'event', foreignField: '_id', as: 'eventData' } },
      { $unwind: '$eventData' },
      { $group: {
        _id: '$event',
        eventTitle: { $first: '$eventData.title' },
        orgName: { $first: '$eventData.orgName' },
        avgUX: { $avg: '$review.uxRating' },
        avgDifficulty: { $avg: '$review.difficultyRating' },
        avgJudging: { $avg: '$review.judgingRating' },
        totalReviews: { $sum: 1 }
      }},
      { $addFields: { overallAvg: { $avg: ['$avgUX', '$avgDifficulty', '$avgJudging'] } } },
      { $sort: { overallAvg: -1 } }
    ]);

    res.json({ success: true, reviews });
  } catch (err) { next(err); }
};

// ── @route  POST /api/admin/send-alert ───────────────
exports.sendBulkAlert = async (req, res, next) => {
  try {
    const { target, alertType, subject, message } = req.body;

    let recipientFilter = { role: 'student' };
    if (target === 'IT') recipientFilter.department = 'IT';
    else if (target === 'CSE') recipientFilter.department = 'CSE';
    // Add more departments as needed

    const recipients = await User.find(recipientFilter).select('_id email firstName');

    // Create notifications
    const notifications = recipients.map(r => ({
      recipient: r._id,
      type: 'admin_alert',
      title: subject,
      message,
    }));
    await Notification.insertMany(notifications);

    // Send bulk emails (batch of 50 to avoid SMTP limits)
    const batchSize = 50;
    for (let i = 0; i < recipients.length; i += batchSize) {
      const batch = recipients.slice(i, i + batchSize);
      await Promise.allSettled(batch.map(r =>
        sendMail({ to: r.email, subject, html: `<p>Hi ${r.firstName},</p><p>${message}</p><p>— HackBridge Admin, CVR College</p>` })
      ));
    }

    res.json({ success: true, message: `Alert sent to ${recipients.length} recipients` });
  } catch (err) { next(err); }
};
