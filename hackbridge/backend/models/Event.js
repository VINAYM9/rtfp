const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  // ── Core Info ───────────────────────────────────────
  title:        { type: String, required: true, trim: true },
  description:  { type: String, required: true },
  organizer:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  orgName:      { type: String, required: true },   // denormalized org display name

  // ── Classification ──────────────────────────────────
  category:     { type: String, enum: ['AI/ML','Web Dev','IoT','Security','Blockchain','Cloud','Open','Other'], required: true },
  tags:         [{ type: String }],                  // ["Python", "TensorFlow", "NLP"]
  mode:         { type: String, enum: ['online','offline','hybrid'], default: 'online' },
  location:     { type: String },                    // City / "Online"

  // ── Dates ───────────────────────────────────────────
  registrationDeadline: { type: Date, required: true },
  eventStartDate:       { type: Date, required: true },
  eventEndDate:         { type: Date, required: true },
  // After event: students have `certUploadDays` days to upload their certificate
  certUploadDays:       { type: Number, default: 7 },

  // ── Registration Rules ──────────────────────────────
  teamSizeMin:  { type: Number, default: 1 },
  teamSizeMax:  { type: Number, default: 4 },
  maxParticipants: { type: Number },

  // ── Prize & Tracks ──────────────────────────────────
  prizePool:    { type: String },                    // "₹50,000" or "Certificates only"
  tracks:       [{ type: String }],                  // ["NLP", "Computer Vision"]

  // ── Resources ───────────────────────────────────────
  registrationLink: { type: String },
  resourceLinks:    [{ url: String, label: String }],
  bannerEmoji:      { type: String, default: '⚡' },

  // ── Status ──────────────────────────────────────────
  status: {
    type: String,
    enum: ['draft','open','closing_soon','closed','completed'],
    default: 'open'
  },
  isVerified:   { type: Boolean, default: false },   // Admin verified this event

  // ── Analytics ───────────────────────────────────────
  totalRegistrations: { type: Number, default: 0 },
  totalAttended:      { type: Number, default: 0 },
  avgRating:          { type: Number, default: 0 },
  totalReviews:       { type: Number, default: 0 },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual: days remaining for registration
EventSchema.virtual('daysRemaining').get(function() {
  const now = new Date();
  const diff = this.registrationDeadline - now;
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
});

// Virtual: is registration open
EventSchema.virtual('isOpen').get(function() {
  return this.status === 'open' || this.status === 'closing_soon';
});

// Auto-update status based on dates
EventSchema.pre('save', function(next) {
  const now = new Date();
  const daysLeft = Math.ceil((this.registrationDeadline - now) / (1000 * 60 * 60 * 24));
  if (now > this.registrationDeadline) {
    this.status = now > this.eventEndDate ? 'completed' : 'closed';
  } else if (daysLeft <= 3) {
    this.status = 'closing_soon';
  } else {
    this.status = 'open';
  }
  next();
});

EventSchema.index({ category: 1, status: 1 });
EventSchema.index({ tags: 1 });
EventSchema.index({ registrationDeadline: 1 });
EventSchema.index({ organizer: 1 });

module.exports = mongoose.model('Event', EventSchema);
