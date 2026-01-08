const express = require('express');
const router = express.Router();
const { createCase, getUserCases, getAdvocateCases, updateCaseStatus, addCaseMessage } = require('../controllers/caseController');
const { authMiddleware } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(authMiddleware);

// Create case
router.post('/', createCase);

// Get user cases
router.get('/user', getUserCases);

// Get advocate cases
router.get('/advocate', getAdvocateCases);

// Update case status
router.post('/:id/status', updateCaseStatus);

// Add message to case
router.post('/:id/message', addCaseMessage);

module.exports = router;