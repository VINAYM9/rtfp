const Certificate = require('../models/Certificate');
const Registration = require('../models/Registration');
const User = require('../models/User');
const path = require('path');
const { sendCertStatusEmail } = require('../utils/mailer');
const { createNotification } = require('../utils/notificationHelper');

// ── @route  POST /api/certificates/upload ────────
// ── @access Student
const uploadCertificate = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

  const { eventId, eventName, achievementType, notes } = req.body;
  const ext = path.extname(req.file.originalname).toLowerCase();

  // Check for existing pending/verified cert for same event
  if (eventId) {
    const existing = await Certificate.findOne({
      student: req.user._id, event: eventId, status: { $in: ['pending', 'verified'] }
    });
    if (existing) return res.status(400).json({ success: false, message: 'Certificate already submitted for this event' });
  }

  const registration = eventId
    ? await Registration.findOne({ event: eventId, student: req.user._id })
    : null;

  // Check if within deadline
  let deadlineMet = true;
  if (registration?.certDeadline) {
    deadlineMet = new Date() <= new Date(registration.certDeadline);
  }

  const cert = await Certificate.create({
    student: req.user._id,
    event: eventId || undefined,
    registration: registration?._id,
    eventName,
    achievementType,
    filePath: req.file.path,
    fileName: req.file.filename,
    fileType: ext === '.pdf' ? 'pdf' : 'image',
    fileSize: req.file.size,
    notes,
    deadlineMet
  });

  // Mark registration as certificate uploaded
  if (registration) {
    registration.certificateUploaded = true;
    await registration.save();
  }

  res.status(201).json({ success: true, message: 'Certificate submitted for review', certificate: cert });
};

// ── @route  GET /api/certificates/my ─────────────
// ── @access Student
const getMyCertificates = async (req, res) => {
  const certs = await Certificate.find({ student: req.user._id })
    .populate('event', 'title category')
    .sort('-createdAt');
  res.json({ success: true, certificates: certs });
};

// ── @route  GET /api/certificates/audit ──────────
// ── @access Admin
const getAuditQueue = async (req, res) => {
  const { status = 'pending', page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status !== 'all') filter.status = status;

  const certs = await Certificate.find(filter)
    .populate('student', 'firstName lastName rollNumber department email')
    .populate('event', 'title category')
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(Number(limit));

  const total = await Certificate.countDocuments(filter);
  res.json({ success: true, count: certs.length, total, certificates: certs });
};

// ── @route  PUT /api/certificates/:id/approve ────
// ── @access Admin
const approveCertificate = async (req, res) => {
  const cert = await Certificate.findById(req.params.id).populate('student');
  if (!cert) return res.status(404).json({ success: false, message: 'Certificate not found' });

  cert.status = 'verified';
  cert.isLocked = true;           // DATA INTEGRITY: cannot be modified after approval
  cert.reviewedBy = req.user._id;
  cert.reviewedAt = new Date();
  await cert.save();

  // Update student stats
  await User.findByIdAndUpdate(cert.student._id, { $inc: { 'stats.verifiedCerts': 1 } });

  // Update registration attendance
  if (cert.registration) {
    await Registration.findByIdAndUpdate(cert.registration, { status: 'attended' });
  }

  // Count wins
  if (['winner_1st', 'winner_2nd', 'winner_3rd'].includes(cert.achievementType)) {
    await User.findByIdAndUpdate(cert.student._id, { $inc: { 'stats.hackathonWins': 1 } });
  }

  // Notify student
  await createNotification(cert.student._id, 'cert_verified',
    'Certificate Verified ✅',
    `Your certificate for "${cert.eventName}" has been verified by Admin`
  );

  // Send email
  sendCertStatusEmail(cert.student, cert, 'verified').catch(console.error);

  res.json({ success: true, message: 'Certificate verified and locked', certificate: cert });
};

// ── @route  PUT /api/certificates/:id/reject ─────
// ── @access Admin
const rejectCertificate = async (req, res) => {
  const { reason } = req.body;
  const cert = await Certificate.findById(req.params.id).populate('student');
  if (!cert) return res.status(404).json({ success: false, message: 'Certificate not found' });

  cert.status = 'rejected';
  cert.rejectionReason = reason || 'Certificate could not be verified';
  cert.reviewedBy = req.user._id;
  cert.reviewedAt = new Date();
  await cert.save();

  // Update registration to incomplete
  if (cert.registration) {
    await Registration.findByIdAndUpdate(cert.registration, { status: 'incomplete' });
  }

  await createNotification(cert.student._id, 'cert_rejected',
    'Certificate Rejected ❌',
    `Your certificate for "${cert.eventName}" was rejected. Reason: ${cert.rejectionReason}`
  );

  sendCertStatusEmail(cert.student, cert, 'rejected').catch(console.error);

  res.json({ success: true, message: 'Certificate rejected', certificate: cert });
};

module.exports = { uploadCertificate, getMyCertificates, getAuditQueue, approveCertificate, rejectCertificate };
