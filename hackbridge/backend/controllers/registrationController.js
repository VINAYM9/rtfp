const Registration = require('../models/Registration');
const Event = require('../models/Event');
const User = require('../models/User');
const { Notification } = require('../models/Other');
const { sendMail } = require('../utils/mailer');
const { uploadToCloudinary } = require('../middleware/upload');

// ── @route  POST /api/registrations/:eventId ─────────
exports.registerForEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    if (!event.isOpen) {
      return res.status(400).json({ success: false, message: 'Registration is closed for this event' });
    }

    // Check already registered
    const existing = await Registration.findOne({ student: req.user.id, event: event._id });
    if (existing) return res.status(400).json({ success: false, message: 'You are already registered for this event' });

    // Certificate upload deadline = event end + certUploadDays
    const certDeadline = new Date(event.eventEndDate);
    certDeadline.setDate(certDeadline.getDate() + event.certUploadDays);

    const reg = await Registration.create({
      student: req.user.id,
      event: event._id,
      teamName: req.body.teamName,
      teamMembers: req.body.teamMembers || [],
      selectedTrack: req.body.selectedTrack,
      certificateDeadline: certDeadline,
    });

    // Update event stats
    await Event.findByIdAndUpdate(event._id, { $inc: { totalRegistrations: 1 } });

    // Update student stats
    await User.findByIdAndUpdate(req.user.id, { $inc: { 'stats.totalEvents': 1 } });

    // Notification
    await Notification.create({
      recipient: req.user.id,
      type: 'registration_confirm',
      title: `✅ Registered for ${event.title}`,
      message: `You've successfully registered. Event: ${new Date(event.eventStartDate).toDateString()}. Certificate upload deadline: ${certDeadline.toDateString()}.`,
      metadata: { eventId: event._id, registrationId: reg._id }
    });

    // Confirmation email
    const user = await User.findById(req.user.id);
    await sendMail({
      to: user.email,
      subject: `✅ Registration Confirmed — ${event.title}`,
      html: `<h2>Registration Confirmed!</h2>
             <p>Hi ${user.firstName},</p>
             <p>You are successfully registered for <strong>${event.title}</strong>.</p>
             <ul>
               <li>📅 Event Date: ${new Date(event.eventStartDate).toDateString()}</li>
               <li>📍 Mode: ${event.mode}</li>
               <li>⏰ Certificate Upload Deadline: ${certDeadline.toDateString()}</li>
             </ul>
             <p>Remember to upload your participation certificate within ${event.certUploadDays} days of the event.</p>
             <p>— HackBridge, CVR College</p>`
    });

    res.status(201).json({ success: true, registration: reg });
  } catch (err) { next(err); }
};

// ── @route  GET /api/registrations/my ────────────────
exports.getMyRegistrations = async (req, res, next) => {
  try {
    const regs = await Registration.find({ student: req.user.id })
      .populate('event', 'title orgName category eventStartDate eventEndDate status bannerEmoji prizePool')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: regs.length, registrations: regs });
  } catch (err) { next(err); }
};

// ── @route  DELETE /api/registrations/:eventId ───────
exports.cancelRegistration = async (req, res, next) => {
  try {
    const reg = await Registration.findOne({ student: req.user.id, event: req.params.eventId });
    if (!reg) return res.status(404).json({ success: false, message: 'Registration not found' });

    const event = await Event.findById(req.params.eventId);
    if (event && new Date() > event.eventStartDate) {
      return res.status(400).json({ success: false, message: 'Cannot cancel after event has started' });
    }

    await reg.deleteOne();
    await Event.findByIdAndUpdate(req.params.eventId, { $inc: { totalRegistrations: -1 } });
    await User.findByIdAndUpdate(req.user.id, { $inc: { 'stats.totalEvents': -1 } });

    res.json({ success: true, message: 'Registration cancelled' });
  } catch (err) { next(err); }
};

// ── @route  POST /api/certificates/upload/:registrationId ──
exports.uploadCertificate = async (req, res, next) => {
  try {
    const reg = await Registration.findById(req.params.registrationId)
      .populate('event', 'title certUploadDays');
    if (!reg) return res.status(404).json({ success: false, message: 'Registration not found' });
    if (reg.student.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not your registration' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a file' });
    }

    // Check deadline
    if (new Date() > reg.certificateDeadline) {
      return res.status(400).json({ success: false, message: 'Certificate upload deadline has passed' });
    }

    // Upload to Cloudinary
    const result = await uploadToCloudinary(
      req.file.buffer,
      `${req.user.id}_${reg.event._id}`,
      'hackbridge/certificates'
    );

    reg.certificateUrl = result.secure_url;
    reg.certificatePublicId = result.public_id;
    reg.certificateStatus = 'pending_review';
    reg.certificateUploadedAt = new Date();
    reg.achievement = req.body.achievement || 'participation';
    await reg.save();

    // Notify admins
    const admins = await User.find({ role: 'admin' }).select('_id');
    const adminNotifs = admins.map(a => ({
      recipient: a._id,
      type: 'cert_approved',
      title: `New certificate submitted for review`,
      message: `${req.user.firstName} ${req.user.lastName} submitted a certificate for ${reg.event.title}. Waiting for your review.`,
      metadata: { registrationId: reg._id }
    }));
    if (adminNotifs.length > 0) await Notification.insertMany(adminNotifs);

    // Notify student
    await Notification.create({
      recipient: req.user.id,
      type: 'cert_approved',
      title: '📤 Certificate Submitted',
      message: `Your certificate for ${reg.event.title} has been submitted and is pending Admin review. You'll be notified once reviewed.`,
    });

    res.json({ success: true, message: 'Certificate uploaded and pending review', registration: reg });
  } catch (err) { next(err); }
};

// ── @route  GET /api/certificates/pending  (Admin) ───
exports.getPendingCertificates = async (req, res, next) => {
  try {
    const pending = await Registration.find({ certificateStatus: 'pending_review' })
      .populate('student', 'firstName lastName rollNumber department email')
      .populate('event', 'title category')
      .sort({ certificateUploadedAt: 1 });
    res.json({ success: true, count: pending.length, certificates: pending });
  } catch (err) { next(err); }
};

// ── @route  PUT /api/certificates/review/:regId (Admin)
exports.reviewCertificate = async (req, res, next) => {
  try {
    const { action, rejectReason } = req.body;  // action: 'approve' | 'reject'
    if (!['approve','reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Action must be approve or reject' });
    }

    const reg = await Registration.findById(req.params.regId)
      .populate('student', 'firstName lastName email _id')
      .populate('event', 'title');
    if (!reg) return res.status(404).json({ success: false, message: 'Registration not found' });

    reg.certificateStatus = action === 'approve' ? 'approved' : 'rejected';
    reg.reviewedBy = req.user.id;
    reg.reviewedAt = new Date();
    if (action === 'reject') reg.rejectReason = rejectReason;
    if (action === 'approve') {
      reg.attendance = 'attended';
      // Update student stats
      await User.findByIdAndUpdate(reg.student._id, {
        $inc: {
          'stats.verifiedCerts': 1,
          ...(reg.achievement !== 'participation' && reg.achievement !== 'none' ? { 'stats.hackathonWins': 1 } : {})
        }
      });
    }
    await reg.save();

    // Notify student
    const isApproved = action === 'approve';
    await Notification.create({
      recipient: reg.student._id,
      type: isApproved ? 'cert_approved' : 'cert_rejected',
      title: isApproved ? `✅ Certificate Verified — ${reg.event.title}` : `❌ Certificate Rejected — ${reg.event.title}`,
      message: isApproved
        ? `Your certificate for ${reg.event.title} has been verified by Admin and added to your portfolio.`
        : `Your certificate for ${reg.event.title} was rejected. Reason: ${rejectReason}. Please resubmit the original certificate.`,
    });

    // Email student
    await sendMail({
      to: reg.student.email,
      subject: isApproved ? `✅ Certificate Verified — ${reg.event.title}` : `❌ Certificate Rejected — ${reg.event.title}`,
      html: isApproved
        ? `<h2>Certificate Verified! 🎉</h2><p>Hi ${reg.student.firstName}, your certificate for <strong>${reg.event.title}</strong> has been verified and added to your HackBridge portfolio.</p>`
        : `<h2>Certificate Rejected</h2><p>Hi ${reg.student.firstName}, your certificate for <strong>${reg.event.title}</strong> was rejected.</p><p><strong>Reason:</strong> ${rejectReason}</p><p>Please resubmit the original certificate.</p>`
    });

    res.json({ success: true, message: `Certificate ${action}d successfully`, registration: reg });
  } catch (err) { next(err); }
};
