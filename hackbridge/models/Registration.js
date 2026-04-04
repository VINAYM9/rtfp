const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  event:      { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  student:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  teamName:   { type: String, trim: true },
  teamMembers:[{ type: String }],   // Roll numbers of teammates

  skillTrack: { type: String },     // "NLP", "Computer Vision" etc.

  status: {
    type: String,
    enum: ['registered','attended','incomplete','withdrawn'],
    default: 'registered'
  },

  attendanceMarked: { type: Boolean, default: false },
  certificateUploaded: { type: Boolean, default: false },

  // Deadline for certificate upload (set by admin after event ends)
  certDeadline: { type: Date },

  confirmedAt: { type: Date, default: Date.now },
  confirmationEmailSent: { type: Boolean, default: false }

}, { timestamps: true });

// Ensure one registration per student per event
registrationSchema.index({ event: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('Registration', registrationSchema);
