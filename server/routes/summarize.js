const express = require('express');
const router = express.Router();
const {
  generateDocumentSummary,
  generateDocumentPictogram,
  generateDocumentAudio,
  processDocument,
  getDocumentAnalysis
} = require('../controllers/summarizeController');
const { authMiddleware } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(authMiddleware);

/**
 * @route   POST /api/summarize/:id/summary
 * @desc    Generate a summary for a document
 * @access  Private
 */
router.post('/:id/summary', async (req, res) => {
  try {
    const { id } = req.params;
    const { language = 'english' } = req.body;
    
    const result = await generateDocumentSummary(id, language);
    res.json(result);
  } catch (error) {
    console.error('Summary generation error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to generate summary' 
    });
  }
});

/**
 * @route   POST /api/summarize/:id/pictogram
 * @desc    Generate a pictogram for a document
 * @access  Private
 */
router.post('/:id/pictogram', async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    
    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'Text is required to generate a pictogram'
      });
    }
    
    const result = await generateDocumentPictogram(id, text);
    res.json(result);
  } catch (error) {
    console.error('Pictogram generation error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to generate pictogram' 
    });
  }
});

/**
 * @route   POST /api/summarize/:id/audio
 * @desc    Generate audio for a document summary
 * @access  Private
 */
router.post('/:id/audio', async (req, res) => {
  try {
    const { id } = req.params;
    const { text, language = 'english' } = req.body;
    
    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'Text is required to generate audio'
      });
    }
    
    const result = await generateDocumentAudio(id, text, language);
    res.json(result);
  } catch (error) {
    console.error('Audio generation error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to generate audio' 
    });
  }
});

/**
 * @route   POST /api/summarize/:id/process
 * @desc    Process a document (summary, pictogram, audio)
 * @access  Private
 */
router.post('/:id/process', async (req, res) => {
  try {
    const { id } = req.params;
    const { language = 'english' } = req.body;
    
    const result = await processDocument(id, { language });
    res.json(result);
  } catch (error) {
    console.error('Document processing error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to process document' 
    });
  }
});

/**
 * @route   GET /api/summarize/:id/analysis
 * @desc    Get document analysis (summary, pictogram, audio, forensic)
 * @access  Private
 */
router.get('/:id/analysis', async (req, res) => {
  try {
    const { id } = req.params;
    const { language = 'english', refresh = false } = req.query;
    
    const result = await getDocumentAnalysis(id, { 
      language, 
      refresh: refresh === 'true' 
    });
    
    res.json(result);
  } catch (error) {
    console.error('Document analysis error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to get document analysis' 
    });
  }
});

module.exports = router;
