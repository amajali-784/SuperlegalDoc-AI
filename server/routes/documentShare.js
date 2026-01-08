const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const {
    shareDocument,
    getSharedDocuments,
    updateSharePermissions,
    revokeShare
} = require('../controllers/documentShareController');

// Apply auth middleware to all routes
router.use(authMiddleware);

// Share a document with an advocate
router.post('/share', shareDocument);

// Get documents shared with a user
router.get('/shared-with-me', getSharedDocuments);

// Update share permissions
router.put('/permissions/:shareId', updateSharePermissions);

// Revoke document share
router.delete('/revoke/:shareId', revokeShare);

module.exports = router;