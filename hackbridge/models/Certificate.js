const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  student:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event:        { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  registration: { type: mongoose.Schema.Types.ObjectId, ref: 'Registration' },

  eventName:    { type: String, required: true },   // in case event is external
  achievementType: {
    type: String,
    enum: ['participation','winner_1st','winner_2nd','winner_3rd','special_award','certification'],
    required: true
  },

  // File info (uploaded via Multer)
  filePath:     { type: String, required: true },
  fileName:     { type: String },
  fileType:     { type: String },   // "pdf" | "image"
  fileSize:     { type: Number },

  notes:        { type: String },

  // ── THE TRUST LAYER ─────────────────────────────
  status: {
    type: String,
    enum: ['pending','verified','rejected'],
    default: 'pending'
  },
  reviewedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Admin
  reviewedAt:   { type: Date },
  rejectionReason: { type: String },

  // Once verified — locked, cannot be modified
  isLocked:     { type: Boolean, default: false },

  submittedAt:  { type: Date, default: Date.now },
  deadlineMet:  { type: Boolean, default: true }

}, { timestamps: true });

module.exports = mongoose.model('Certificate', certificateSchema);
