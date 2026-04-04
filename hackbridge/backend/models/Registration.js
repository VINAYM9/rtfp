const mongoose = require('mongoose');

const RegistrationSchema = new mongoose.Schema({
  student:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event:      { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },

  // ── Team Info ───────────────────────────────────────
  teamName:   { type: String },
  teamMembers:[{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],  // other student IDs

  // ── Track ───────────────────────────────────────────
  selectedTrack: { type: String },

  // ── Attendance & Status ─────────────────────────────
  attendance: {
    type: String,
    enum: ['registered', 'attended', 'absent', 'incomplete'],
    default: 'registered'
  },

  // ── Certificate ─────────────────────────────────────
  certificateStatus: {
    type: String,
    enum: ['not_uploaded', 'pending_review', 'approved', 'rejected'],
    default: 'not_uploaded'
  },
  certificateUrl:      { type: String },
  certificatePublicId: { type: String },  // Cloudinary public_id
  certificateDeadline: { type: Date },    // eventEndDate + certUploadDays
  certificateUploadedAt: { type: Date },
  
  // ── Achievement ─────────────────────────────────────
  achievement: {
    type: String,
    enum: ['participation', '1st', '2nd', '3rd', 'special', 'none'],
    default: 'none'
  },

  // ── Admin Review ────────────────────────────────────
  reviewedBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt:    { type: Date },
  rejectReason:  { type: String },

  // ── Review (student rates the event) ────────────────
  review: {
    uxRating:      { type: Number, min: 1, max: 5 },
    difficultyRating: { type: Number, min: 1, max: 5 },
    judgingRating: { type: Number, min: 1, max: 5 },
    comment:       { type: String },
    submittedAt:   { type: Date },
  },
}, {
  timestamps: true
});

// One registration per student per event
RegistrationSchema.index({ student: 1, event: 1 }, { unique: true });
RegistrationSchema.index({ event: 1, certificateStatus: 1 });
RegistrationSchema.index({ student: 1, attendance: 1 });
RegistrationSchema.index({ certificateDeadline: 1, certificateStatus: 1 });

module.exports = mongoose.model('Registration', RegistrationSchema);
