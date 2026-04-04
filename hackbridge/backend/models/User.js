const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const UserSchema = new mongoose.Schema({
  // ── Basic Info ──────────────────────────────────────
  firstName:  { type: String, required: true, trim: true },
  lastName:   { type: String, required: true, trim: true },
  email:      { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:   { type: String, required: true, minlength: 8, select: false },
  role:       { type: String, enum: ['student', 'organizer', 'admin'], default: 'student' },
  avatar:     { type: String, default: '' },
  isActive:   { type: Boolean, default: true },

  // ── Student Fields ──────────────────────────────────
  rollNumber:   { type: String, sparse: true, unique: true },
  department:   { type: String, enum: ['IT','CSE','ECE','EEE','MECH','CIVIL','OTHER'], },
  batch:        { type: String },           // e.g. "2024-2028"
  year:         { type: Number, min: 1, max: 4 },
  section:      { type: String },
  mentor:       { type: String },
  skills:       [{ type: String }],         // ["Python", "React", "AI/ML"]
  interests:    [{ type: String }],         // interest tags for recommendations

  // ── Organizer Fields ────────────────────────────────
  organization: { type: String },
  designation:  { type: String },

  // ── Stats (denormalized for fast reads) ─────────────
  stats: {
    totalEvents:     { type: Number, default: 0 },
    verifiedCerts:   { type: Number, default: 0 },
    hackathonWins:   { type: Number, default: 0 },
    portfolioScore:  { type: Number, default: 0 },
  },

  // ── Auth ────────────────────────────────────────────
  resetPasswordToken:   String,
  resetPasswordExpire:  Date,
  emailVerified:        { type: Boolean, default: false },
  emailVerifyToken:     String,
  lastLogin:            Date,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual: full name
UserSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Pre-save: hash password
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method: compare password
UserSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Method: sign JWT
UserSchema.methods.getSignedJWT = function() {
  return jwt.sign(
    { id: this._id, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE }
  );
};

// Index for fast student lookups
UserSchema.index({ rollNumber: 1 });
UserSchema.index({ department: 1, role: 1 });
UserSchema.index({ interests: 1 });

module.exports = mongoose.model('User', UserSchema);
