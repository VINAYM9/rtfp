const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title:        { type: String, required: true, trim: true },
  description:  { type: String, required: true },
  organizer:    { type: String, required: true },          // Org name
  postedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  category: {
    type: String,
    enum: ['AI/ML','Web Dev','IoT','Security','Blockchain','Open','Cloud','Mobile'],
    required: true
  },
  tags:         [{ type: String }],     // ["React","Node.js","MongoDB"]
  mode:         { type: String, enum: ['Online','Offline','Hybrid'], default: 'Online' },
  venue:        { type: String },

  registrationDeadline: { type: Date, required: true },
  eventStartDate:       { type: Date },
  eventEndDate:         { type: Date },
  duration:             { type: String },  // "48 Hours"

  teamSize: {
    min: { type: Number, default: 1 },
    max: { type: Number, default: 4 }
  },

  prize:        { type: String },       // "₹50,000" or "$5,000"
  registrationLink: { type: String },   // external link

  bannerEmoji:  { type: String, default: '⚡' },
  bannerColor:  { type: String, default: 'linear-gradient(135deg,#1a0533,#2d1b69)' },

  status: {
    type: String,
    enum: ['upcoming','live','closing_soon','closed'],
    default: 'upcoming'
  },

  isApproved:   { type: Boolean, default: true },   // admin can unpublish
  isFeatured:   { type: Boolean, default: false },

  registrationCount: { type: Number, default: 0 },

  reviews: [{
    user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    uxRating:    { type: Number, min: 1, max: 5 },
    difficulty:  { type: Number, min: 1, max: 5 },
    judgingQuality: { type: Number, min: 1, max: 5 },
    comment:     { type: String },
    createdAt:   { type: Date, default: Date.now }
  }],

  avgRating: { type: Number, default: 0 }

}, { timestamps: true });

// ── Auto-update status based on deadline ────────
eventSchema.methods.updateStatus = function() {
  const now = new Date();
  const deadline = new Date(this.registrationDeadline);
  const diff = (deadline - now) / (1000 * 60 * 60 * 24);
  if (now > deadline)         this.status = 'closed';
  else if (diff <= 3)         this.status = 'closing_soon';
  else if (this.eventStartDate && now >= new Date(this.eventStartDate)) this.status = 'live';
  else                        this.status = 'upcoming';
};

// ── Compute average rating ───────────────────────
eventSchema.methods.computeAvgRating = function() {
  if (!this.reviews.length) { this.avgRating = 0; return; }
  const total = this.reviews.reduce((sum, r) =>
    sum + ((r.uxRating + r.difficulty + r.judgingQuality) / 3), 0);
  this.avgRating = parseFloat((total / this.reviews.length).toFixed(1));
};

module.exports = mongoose.model('Event', eventSchema);
