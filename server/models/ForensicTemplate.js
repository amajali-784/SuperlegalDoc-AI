const mongoose = require('mongoose');

const ForensicTemplateSchema = new mongoose.Schema({
  documentType: {
    type: String,
    required: true,
    enum: ['aadhaar', 'pan', 'dl', 'passport', 'voter_id', 'cin', 'legal_notice', 
           'affidavit', 'court_case', 'university_result', 'salary_slip', 'other']
  },
  
  name: {
    type: String,
    required: true
  },
  
  isOfficial: {
    type: Boolean,
    default: false
  },
  
  region: {
    type: String,
    default: 'india'
  },
  
  state: {
    type: String // For state-specific documents like DL
  },
  
  // Template features for matching
  features: {
    width: Number,
    height: Number,
    aspectRatio: Number,
    histogram: [Number],
    edges: Buffer,
    colorProfile: String,
    layoutCheckpoints: [{
      x: Number,
      y: Number,
      type: String, // 'logo', 'photo', 'signature', 'qr', 'text_block'
      description: String
    }]
  },
  
  // Pattern rules for validation
  patterns: {
    numberFormat: String, // Regex pattern
    qrRequired: Boolean,
    signatureRequired: Boolean,
    photoRequired: Boolean,
    hologramExpected: Boolean,
    watermarkExpected: Boolean
  },
  
  // Reference image stored in Supabase or as Buffer
  referenceImage: {
    url: String,
    supabasePath: String,
    buffer: Buffer
  },
  
  // Security features expected in genuine documents
  securityFeatures: [{
    name: String,
    description: String,
    location: String,
    critical: Boolean // If missing, document is likely fake
  }],
  
  // Known fake indicators
  fakeIndicators: [{
    type: String,
    description: String,
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical']
    }
  }],
  
  version: {
    type: String,
    default: '1.0'
  },
  
  validFrom: Date,
  validUntil: Date,
  
  metadata: {
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    verifiedAt: Date,
    source: String, // 'official_website', 'government', 'verified_sample'
    notes: String
  }
});

// Indexes
ForensicTemplateSchema.index({ documentType: 1, isOfficial: 1 });
ForensicTemplateSchema.index({ documentType: 1, state: 1 });

module.exports = mongoose.model('ForensicTemplate', ForensicTemplateSchema);
