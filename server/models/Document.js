const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  filename: {
    type: String,
    required: true
  },
  fileId: {
    type: mongoose.Schema.Types.ObjectId,
    required: false
  },
  s3Url: {
    type: String,
    required: false
  },
  docType: {
    type: String,
    enum: ['rental', 'bank-loan', 'employment', 'admission', 'funding', 'insurance', 'terms', 'other'],
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  languageDetected: {
    type: String,
    default: 'english'
  },
  ocrRaw: {
    type: String
  },
  parsedText: {
    type: String
  },
  forensicReport: {
    timestamp: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending'
    },
    // Root level fields (as stored by forensic worker)
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    verdict: {
      type: String,
      enum: ['GENUINE', 'LIKELY_GENUINE', 'SUSPICIOUS', 'LIKELY_FAKE', 'INCONCLUSIVE', 'ERROR', 'PENDING', 'UNCERTAIN'],
      default: 'PENDING'
    },
    confidence: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    reasons: [{
      type: String
    }],
    artifacts: [{
      type: String
    }],
    checks: {
      type: mongoose.Schema.Types.Mixed
    },
    assessment: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    // Legacy authentication structure (for backward compatibility)
    authentication: {
      isAuthentic: {
        type: Boolean,
        default: false
      },
      confidence: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
      },
      score: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
      },
      verdict: {
        type: String,
        enum: ['GENUINE', 'LIKELY_GENUINE', 'SUSPICIOUS', 'LIKELY_FAKE', 'INCONCLUSIVE', 'ERROR', 'PENDING', 'UNCERTAIN'],
        default: 'PENDING'
      },
      reasons: [{
        type: String
      }],
      artifacts: [{
        type: String
      }],
      checks: {
        type: mongoose.Schema.Types.Mixed
      }
    },
    analysis: {
      documentType: String,
      issuer: String,
      issueDate: Date,
      expirationDate: Date,
      keyFields: [{
        name: String,
        value: mongoose.Schema.Types.Mixed,
        confidence: Number
      }],
      anomalies: [{
        type: {
          type: String,
          enum: ['TEXT_INCONSISTENCY', 'IMAGE_QUALITY', 'SIGNATURE_MISMATCH', 'TAMPERING', 'OTHER']
        },
        description: String,
        location: String,
        confidence: Number,
        severity: {
          type: String,
          enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
        }
      }]
    },
    metadata: {
      processingTime: Number,
      modelVersion: String,
      apiVersion: String,
      rawResponse: mongoose.Schema.Types.Mixed
    }
  },
  summary: {
    overview: {
      type: String,
      default: ''
    },
    keyPoints: [{
      type: String
    }],
    fullText: {
      type: String
    },
    translatedText: {
      type: Map,
      of: String
    },
    generatedAt: {
      type: Date,
      default: null
    },
    language: {
      type: String,
      default: 'english'
    }
  },
  pictogram: {
    svg: {
      type: String,
      default: ''
    },
    imageUrl: {
      type: String,
      default: null
    },
    description: {
      type: String,
      default: ''
    },
    generatedAt: {
      type: Date,
      default: null
    },
    model: {
      type: String,
      default: 'simple-svg-generator'
    }
  },
  // Legacy field for backward compatibility
  pictogramSvgUrl: {
    type: String,
    default: null
  },
  audio: {
    url: {
      type: String,
      default: null
    },
    duration: {
      type: Number,
      default: 0
    },
    language: {
      type: String,
      default: 'english'
    },
    generatedAt: {
      type: Date,
      default: null
    },
    format: {
      type: String,
      default: 'mp3'
    }
  },
  clauses: [{
    type: {
      type: String,
      required: true
    },
    text: {
      type: String,
      required: true
    },
    risk: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'NONE'],
      default: 'NONE'
    },
    explanation: String,
    suggestions: [String],
    pageNumber: Number,
    boundingBox: {
      x: Number,
      y: Number,
      width: Number,
      height: Number
    }
  }],
  metadata: {
    pageCount: Number,
    fileSize: Number,
    mimeType: String,
    dimensions: {
      width: Number,
      height: Number,
      unit: {
        type: String,
        default: 'px'
      }
    },
    hasText: Boolean,
    hasImages: Boolean,
    hasSignatures: Boolean,
    hasStamps: Boolean
  },
  status: {
    type: String,
    enum: ['uploaded', 'forensic-checking', 'forensic-checked', 'forensic-uncertain', 'ocr-processing', 'ocr-done', 'ai-processing', 'ai-done', 'ready', 'forensic-suspect', 'error'],
    default: 'uploaded'
  },
  murfAudioUrl: {
    type: String,
    default: null
  }
}, {
  timestamps: true, // Automatically add createdAt and updatedAt
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
documentSchema.index({ ownerId: 1, uploadedAt: -1 });
documentSchema.index({ status: 1 });
documentSchema.index({ docType: 1 });
documentSchema.index({ 'forensicReport.verdict': 1 });
documentSchema.index({ 'forensicReport.timestamp': -1 });

module.exports = mongoose.model('Document', documentSchema);