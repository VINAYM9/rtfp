const mongoose = require('mongoose');

const teamRequestSchema = new mongoose.Schema({
  postedBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event:       { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  eventName:   { type: String, required: true },

  skillNeeded: { type: String, required: true },
  spotsNeeded: { type: Number, default: 1 },
  message:     { type: String },

  status:      { type: String, enum: ['open','filled','closed'], default: 'open' },

  applicants: [{
    user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    message:   { type: String },
    status:    { type: String, enum: ['pending','accepted','rejected'], default: 'pending' },
    appliedAt: { type: Date, default: Date.now }
  }]

}, { timestamps: true });

module.exports = mongoose.model('TeamRequest', teamRequestSchema);
