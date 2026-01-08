const express = require('express');
const router = express.Router();
const { uploadDocument, getDocumentById, getDocumentByIdForAdvocate, getUserDocuments, runForensicAnalysis, getDocumentFile, getDocumentFileForAdvocate, deleteDocument, generateMurfVoice, getMockAudio } = require('../controllers/documentController');
const { authMiddleware } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Apply auth middleware to all routes
router.use(authMiddleware);

// Upload document
router.post('/upload', upload.single('document'), uploadDocument);

// Get document by ID (owner access)
router.get('/:id', getDocumentById);

// Get document by ID for advocate access (case-based permissions)
router.get('/:id/advocate', getDocumentByIdForAdvocate);

// Get user documents
router.get('/', getUserDocuments);

// Run forensic analysis on document
router.post('/:id/forensic', runForensicAnalysis);

// Generate Murf AI voice for document summary
router.post('/:id/murf-voice', generateMurfVoice);

// Get mock audio file
router.get('/:id/audio/:filename', getMockAudio);

// Get document file for advocate (case-based access) - MUST come before /:id/file
router.get('/:id/file/advocate', getDocumentFileForAdvocate);

// Get document file (owner access)
router.get('/:id/file', getDocumentFile);

// Delete document
router.delete('/:id', deleteDocument);

module.exports = router;