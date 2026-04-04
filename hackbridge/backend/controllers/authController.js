const User = require('../models/User');
const { Notification } = require('../models/Other');
const { sendMail } = require('../utils/mailer');

// Helper: send token response
const sendTokenResponse = (user, statusCode, res) => {
  const token = user.getSignedJWT();
  user.password = undefined;
  res.status(statusCode).json({ success: true, token, user });
};

// ── @route  POST /api/auth/register ─────────────────
exports.register = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password, role,
            rollNumber, department, batch, year, section,
            organization, designation } = req.body;

    // Check existing
    if (await User.findOne({ email })) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }
    if (rollNumber && await User.findOne({ rollNumber })) {
      return res.status(400).json({ success: false, message: 'Roll number already registered' });
    }

    const user = await User.create({
      firstName, lastName, email, password, role: role || 'student',
      rollNumber, department, batch, year, section,
      organization, designation,
    });

    // Welcome email
    await sendMail({
      to: email,
      subject: '🎉 Welcome to HackBridge — CVR College',
      html: `<h2>Welcome, ${firstName}!</h2>
             <p>Your HackBridge account is ready. Start discovering hackathons, building your portfolio, and connecting with teammates.</p>
             <p>Role: <strong>${user.role}</strong></p>
             <p>— Team HackBridge, CVR College of Engineering</p>`
    });

    // Welcome notification
    await Notification.create({
      recipient: user._id,
      type: 'admin_alert',
      title: 'Welcome to HackBridge! 🎉',
      message: 'Your account has been created. Start exploring hackathons and building your verified portfolio.',
    });

    sendTokenResponse(user, 201, res);
  } catch (err) { next(err); }
};

// ── @route  POST /api/auth/login ─────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    sendTokenResponse(user, 200, res);
  } catch (err) { next(err); }
};

// ── @route  GET /api/auth/me ─────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({ success: true, user });
  } catch (err) { next(err); }
};

// ── @route  PUT /api/auth/me ─────────────────────────
exports.updateMe = async (req, res, next) => {
  try {
    const allowed = ['firstName','lastName','department','batch','year',
                     'section','mentor','skills','interests','organization','designation'];
    const updates = {};
    allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) { next(err); }
};

// ── @route  PUT /api/auth/change-password ────────────
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');

    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }
    user.password = newPassword;
    await user.save();
    sendTokenResponse(user, 200, res);
  } catch (err) { next(err); }
};
