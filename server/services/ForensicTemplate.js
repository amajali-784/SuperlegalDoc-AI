const mongoose = require('mongoose');

const forensicTemplateSchema = new mongoose.Schema({
  documentType: {
    type: String,
    required: true,
    enum: ['aadhaar', 'pan', 'dl', 'passport', 'other']
  },
  isOfficial: {
    type: Boolean,
    default: false
  },
  features: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
forensicTemplateSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('ForensicTemplate', forensicTemplateSchema);