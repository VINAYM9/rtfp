const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  description: { type: String },
  type:        { type: String, enum: ['github','pdf','video','notion','link'], required: true },
  url:         { type: String, required: true },
  tags:        [{ type: String }],
  addedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isApproved:  { type: Boolean, default: false },  // Admin must approve
  isHallOfFame:{ type: Boolean, default: false },
  views:       { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Resource', resourceSchema);
