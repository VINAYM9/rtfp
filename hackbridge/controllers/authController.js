const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendWelcomeEmail } = require('../utils/mailer');

// ── Generate JWT ──────────────────────────────────
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

// ── @route  POST /api/auth/register ──────────────
// ── @access Public
const register = async (req, res) => {
  const { firstName, lastName, email, password, role, rollNumber, department, batch, year, section } = req.body;

  const exists = await User.findOne({ email });
  if (exists) return res.status(400).json({ success: false, message: 'Email already registered' });

  if (role === 'student' && !rollNumber) {
    return res.status(400).json({ success: false, message: 'Roll number required for students' });
  }

  const user = await User.create({
    firstName, lastName, email, password, role: role || 'student',
    rollNumber, department, batch, year, section
  });

  // Send welcome email (non-blocking)
  sendWelcomeEmail(user).catch(console.error);

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    token: generateToken(user._id),
    user: {
      _id: user._id, firstName: user.firstName, lastName: user.lastName,
      email: user.email, role: user.role, department: user.department,
      rollNumber: user.rollNumber
    }
  });
};

// ── @route  POST /api/auth/login ──────────────────
// ── @access Public
const login = async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password)
    return res.status(400).json({ success: false, message: 'Email and password required' });

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password)))
    return res.status(401).json({ success: false, message: 'Invalid credentials' });

  if (role && user.role !== role)
    return res.status(403).json({ success: false, message: `This account is registered as '${user.role}'` });

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    token: generateToken(user._id),
    user: {
      _id: user._id, firstName: user.firstName, lastName: user.lastName,
      email: user.email, role: user.role, department: user.department,
      rollNumber: user.rollNumber, stats: user.stats
    }
  });
};

// ── @route  GET /api/auth/me ──────────────────────
// ── @access Private
const getMe = async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json({ success: true, user });
};

// ── @route  POST /api/auth/logout ─────────────────
const logout = (req, res) => res.json({ success: true, message: 'Logged out' });

module.exports = { register, login, getMe, logout };
