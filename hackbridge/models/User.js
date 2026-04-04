const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  firstName:   { type: String, required: true, trim: true },
  lastName:    { type: String, required: true, trim: true },
  email:       { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:    { type: String, required: true, minlength: 8, select: false },
  rollNumber:  { type: String, trim: true, uppercase: true },
  role:        { type: String, enum: ['student', 'organizer', 'admin'], default: 'student' },

  // Student-specific
  department:  { type: String, enum: ['IT','CSE','ECE','EEE','MECH','CIVIL','OTHER'] },
  batch:       { type: String },           // e.g. "2024-2028"
  section:     { type: String },
  year:        { type: Number, min: 1, max: 4 },
  skills:      [{ type: String }],         // ["Python","React","AI/ML"]
  interests:   [{ type: String }],         // used for smart recommendations

  // Profile
  bio:         { type: String, maxlength: 300 },
  githubUrl:   { type: String },
  linkedinUrl: { type: String },
  avatar:      { type: String },

  // Account
  isActive:    { type: Boolean, default: true },
  isVerified:  { type: Boolean, default: false },
  lastLogin:   { type: Date },

  // Stats (denormalized for quick access)
  stats: {
    totalRegistrations: { type: Number, default: 0 },
    verifiedCerts:      { type: Number, default: 0 },
    hackathonWins:      { type: Number, default: 0 },
  }
}, { timestamps: true });

// ── Pre-save: hash password ─────────────────────
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ── Method: compare password ────────────────────
userSchema.methods.matchPassword = async function(entered) {
  return await bcrypt.compare(entered, this.password);
};

// ── Virtual: full name ──────────────────────────
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

userSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('User', userSchema);
