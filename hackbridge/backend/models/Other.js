const mongoose = require('mongoose');

// ── TEAM REQUEST ─────────────────────────────────────
const TeamRequestSchema = new mongoose.Schema({
  poster:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event:      { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  eventName:  { type: String, required: true },       // if event not on platform
  skillNeeded:{ type: String, required: true },
  teamSize:   { type: String, required: true },
  message:    { type: String, required: true },
  status:     { type: String, enum: ['open','filled','closed'], default: 'open' },
  applicants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

// ── RESOURCE ─────────────────────────────────────────
const ResourceSchema = new mongoose.Schema({
  title:      { type: String, required: true },
  description:{ type: String },
  url:        { type: String, required: true },
  type:       { type: String, enum: ['github','pdf','video','notion','other'], default: 'other' },
  tags:       [{ type: String }],
  addedBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isAdminVerified: { type: Boolean, default: false },
  linkedEvent:{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  viewCount:  { type: Number, default: 0 },
}, { timestamps: true });

// ── NOTIFICATION ─────────────────────────────────────
const NotificationSchema = new mongoose.Schema({
  recipient:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['cert_approved','cert_rejected','deadline_reminder','new_event',
           'team_request','registration_confirm','admin_alert','github_approved'],
    required: true
  },
  title:      { type: String, required: true },
  message:    { type: String, required: true },
  link:       { type: String },
  isRead:     { type: Boolean, default: false },
  metadata:   { type: mongoose.Schema.Types.Mixed },  // extra context
}, { timestamps: true });

NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

// ── HALL OF FAME ─────────────────────────────────────
const HallOfFameSchema = new mongoose.Schema({
  title:        { type: String, required: true },
  description:  { type: String },
  team:         [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  teamNames:    [{ type: String }],
  event:        { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  eventName:    { type: String },
  achievement:  { type: String, enum: ['1st','2nd','3rd','special'], required: true },
  githubUrl:    { type: String, required: true },
  techStack:    [{ type: String }],
  department:   { type: String },
  year:         { type: Number },
  addedBy:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },  // admin
  trophy:       { type: String, default: '🏆' },
  likes:        { type: Number, default: 0 },
}, { timestamps: true });

module.exports = {
  TeamRequest:  mongoose.model('TeamRequest', TeamRequestSchema),
  Resource:     mongoose.model('Resource', ResourceSchema),
  Notification: mongoose.model('Notification', NotificationSchema),
  HallOfFame:   mongoose.model('HallOfFame', HallOfFameSchema),
};
