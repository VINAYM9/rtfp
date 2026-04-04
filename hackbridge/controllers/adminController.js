const User = require('../models/User');
const Event = require('../models/Event');
const Certificate = require('../models/Certificate');
const Registration = require('../models/Registration');
const Resource = require('../models/Resource');
const { sendBulkAlert } = require('../utils/mailer');

// ── @route  GET /api/admin/dashboard ─────────────
const getDashboardStats = async (req, res) => {
  const [
    totalStudents, totalEvents, totalCerts, pendingAudits,
    verifiedCerts, activeEvents
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Event.countDocuments(),
    Certificate.countDocuments(),
    Certificate.countDocuments({ status: 'pending' }),
    Certificate.countDocuments({ status: 'verified' }),
    Event.countDocuments({ status: { $in: ['upcoming', 'live', 'closing_soon'] } })
  ]);

  // Department participation breakdown
  const deptStats = await Registration.aggregate([
    { $lookup: { from: 'users', localField: 'student', foreignField: '_id', as: 'studentData' } },
    { $unwind: '$studentData' },
    { $group: { _id: '$studentData.department', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);

  // Skill trends (from student interests)
  const skillTrends = await User.aggregate([
    { $match: { role: 'student' } },
    { $unwind: '$interests' },
    { $group: { _id: '$interests', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 8 }
  ]);

  // Monthly registrations (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const monthlyRegs = await Registration.aggregate([
    { $match: { createdAt: { $gte: sixMonthsAgo } } },
    { $group: {
      _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
      count: { $sum: 1 }
    }},
    { $sort: { '_id.year': 1, '_id.month': 1 } }
  ]);

  res.json({
    success: true,
    stats: { totalStudents, totalEvents, totalCerts, pendingAudits, verifiedCerts, activeEvents },
    deptStats,
    skillTrends,
    monthlyRegs
  });
};

// ── @route  GET /api/admin/students ──────────────
const getAllStudents = async (req, res) => {
  const { dept, search, page = 1, limit = 20 } = req.query;
  const filter = { role: 'student' };
  if (dept) filter.department = dept;
  if (search) {
    filter.$or = [
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
      { rollNumber: { $regex: search, $options: 'i' } }
    ];
  }

  const students = await User.find(filter)
    .select('-password')
    .sort('-stats.verifiedCerts')
    .skip((page - 1) * limit)
    .limit(Number(limit));

  const total = await User.countDocuments(filter);
  res.json({ success: true, total, students });
};

// ── @route  POST /api/admin/send-alert ───────────
const sendAlert = async (req, res) => {
  const { target, subject, message, alertType } = req.body;

  let filter = { role: 'student' };
  if (target === 'IT Department') filter.department = 'IT';
  else if (target === 'CSE Department') filter.department = 'CSE';

  const students = await User.find(filter).select('email firstName');

  // Send bulk email (non-blocking)
  sendBulkAlert(students, subject, message).catch(console.error);

  res.json({ success: true, message: `Alert queued for ${students.length} students` });
};

// ── @route  GET /api/admin/hall-of-fame ──────────
const getHallOfFame = async (req, res) => {
  const resources = await Resource.find({ isHallOfFame: true, isApproved: true })
    .populate('addedBy', 'firstName lastName')
    .sort('-createdAt');
  res.json({ success: true, resources });
};

// ── @route  POST /api/admin/hall-of-fame/:id/approve ──
const approveHallOfFame = async (req, res) => {
  const resource = await Resource.findByIdAndUpdate(
    req.params.id,
    { isApproved: true, isHallOfFame: true },
    { new: true }
  );
  if (!resource) return res.status(404).json({ success: false, message: 'Resource not found' });
  res.json({ success: true, resource });
};

// ── @route  GET /api/admin/review-analysis ───────
const getReviewAnalysis = async (req, res) => {
  const analysis = await Event.aggregate([
    { $match: { 'reviews.0': { $exists: true } } },
    { $project: {
      title: 1, avgRating: 1,
      uxAvg: { $avg: '$reviews.uxRating' },
      diffAvg: { $avg: '$reviews.difficulty' },
      judgeAvg: { $avg: '$reviews.judgingQuality' },
      reviewCount: { $size: '$reviews' }
    }},
    { $sort: { avgRating: -1 } }
  ]);
  res.json({ success: true, analysis });
};

module.exports = {
  getDashboardStats, getAllStudents, sendAlert,
  getHallOfFame, approveHallOfFame, getReviewAnalysis
};
