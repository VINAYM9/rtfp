const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: [
      'cert_verified','cert_rejected','cert_deadline',
      'event_registered','event_reminder','new_event_match',
      'team_request','team_accepted','team_rejected',
      'github_approved','admin_alert'
    ],
    required: true
  },
  title:      { type: String, required: true },
  message:    { type: String, required: true },
  link:       { type: String },     // frontend route to navigate to
  isRead:     { type: Boolean, default: false },
  emailSent:  { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
