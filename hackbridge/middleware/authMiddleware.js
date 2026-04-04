const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ── Verify JWT token ─────────────────────────────
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized — no token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ success: false, message: 'User not found' });
    if (!req.user.isActive) return res.status(403).json({ success: false, message: 'Account disabled' });
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Token invalid or expired' });
  }
};

// ── Role-based access control ────────────────────
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Role '${req.user.role}' does not have access to this resource`
    });
  }
  next();
};

// ── Helpers ──────────────────────────────────────
const adminOnly    = authorize('admin');
const studentOnly  = authorize('student');
const staffOnly    = authorize('admin', 'organizer');

module.exports = { protect, authorize, adminOnly, studentOnly, staffOnly };
