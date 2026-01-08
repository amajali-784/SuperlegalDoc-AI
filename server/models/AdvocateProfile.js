const mongoose = require('mongoose');

const advocateProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  licenseNumber: {
    type: String,
    required: true
  },
  verified: {
    type: Boolean,
    default: false
  },
  city: {
    type: String,
    required: true
  },
  state: {
    type: String,
    required: true
  },
  country: {
    type: String,
    required: true,
    default: 'India'
  },
  pincode: {
    type: String,
    required: true
  },
  specialization: {
    type: String,
    required: true,
    enum: ['criminal', 'civil', 'corporate', 'family', 'property', 'tax', 'labor', 'constitutional', 'other']
  },
  profilePic: {
    type: String // URL to uploaded image
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('AdvocateProfile', advocateProfileSchema);