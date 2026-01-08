const express = require('express');
const router = express.Router();
const { getCurrentUser } = require('../controllers/userController');

// Get current user profile
router.get('/me', getCurrentUser);

module.exports = router;