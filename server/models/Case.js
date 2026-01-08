const mongoose = require('mongoose');

const caseSchema = new mongoose.Schema({
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  advocateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['requested', 'accepted', 'rejected', 'in_progress', 'resolved'],
    default: 'requested'
  },
  permissions: {
    raw: {
      type: Boolean,
      default: false
    },
    summary: {
      type: Boolean,
      default: true
    },
    pictogram: {
      type: Boolean,
      default: true
    },
    forensic: {
      type: Boolean,
      default: false
    }
  },
  messages: [{
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    senderRole: {
      type: String,
      enum: ['user', 'advocate']
    },
    text: {
      type: String
    },
    attachments: [{
      type: String // URLs to uploaded files
    }],
    createdAt: {
      type: Date,
      default: Date.now
    },
    deleted: {
      type: Boolean,
      default: false
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update updatedAt before saving
caseSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Case', caseSchema);