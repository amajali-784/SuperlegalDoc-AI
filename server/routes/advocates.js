const express = require('express');
const router = express.Router();
const { getAdvocateProfile, updateAdvocateProfile, getAdvocates } = require('../controllers/advocateController');
const { authMiddleware } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(authMiddleware);

// Get advocate profile
router.get('/profile', getAdvocateProfile);

// Update advocate profile
router.post('/profile', updateAdvocateProfile);

// Get advocates (public endpoint for users)
router.get('/list', getAdvocates);

module.exports = router;