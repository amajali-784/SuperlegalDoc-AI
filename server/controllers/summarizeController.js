const Document = require('../models/Document');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs').promises;
const { generatePictogram } = require('../services/pictogramService');
const { generateSpeech } = require('../services/voiceService');
const { processDocumentWithAI } = require('../services/aiService');

/**
 * Generate a summary for a document using AI
 * @param {string} documentId - ID of the document to summarize
 * @param {string} language - Language for the summary (default: 'english')
 * @returns {Promise<Object>} - The generated summary
 */
const generateDocumentSummary = async (documentId, language = 'english') => {
  try {
    // Get the document
    const document = await Document.findById(documentId);
    if (!document) {
      throw new Error('Document not found');
    }

    // Check if we already have a summary in the requested language
    if (document.summary &&
      document.summary.translatedText &&
      document.summary.translatedText.get(language)) {
      return {
        success: true,
        summary: {
          ...document.summary.toObject(),
          translatedText: document.summary.translatedText.get(language)
        }
      };
    }

    // Process the document with AI to generate summary
    const aiResponse = await processDocumentWithAI({
      documentId: document._id,
      text: document.parsedText || '',
      language: language,
      docType: document.docType
    });

    // Update the document with the generated summary
    const summaryUpdate = {
      overview: aiResponse.summary,
      keyPoints: aiResponse.keyPoints || [],
      fullText: document.parsedText,
      generatedAt: new Date(),
      language: language
    };

    // Initialize translatedText if it doesn't exist
    if (!document.summary?.translatedText) {
      summaryUpdate.translatedText = new Map();
    }

    // Add the translated text for the requested language
    if (aiResponse.translatedText) {
      if (!summaryUpdate.translatedText) {
        summaryUpdate.translatedText = document.summary?.translatedText || new Map();
      }
      summaryUpdate.translatedText.set(language, aiResponse.translatedText);
    }

    // Save the updated document
    document.summary = {
      ...document.summary?.toObject(),
      ...summaryUpdate
    };

    await document.save();

    return {
      success: true,
      summary: {
        ...document.summary.toObject(),
        translatedText: document.summary.translatedText.get(language)
      }
    };
  } catch (error) {
    console.error('Error generating document summary:', error);
    throw new Error(`Failed to generate summary: ${error.message}`);
  }
};

/**
 * Generate a pictogram for a document
 * @param {string} documentId - ID of the document
 * @param {string} summaryText - Text to generate pictogram for
 * @returns {Promise<Object>} - The generated pictogram data
 */
const generateDocumentPictogram = async (documentId, summaryText) => {
  try {
    // Generate the pictogram
    const pictogramData = await generatePictogram(summaryText);

    // Update the document with the pictogram data
    await Document.findByIdAndUpdate(documentId, {
      'pictogram': {
        imageUrl: pictogramData.imageUrl,
        description: pictogramData.description,
        generatedAt: new Date(),
        model: pictogramData.model || 'default'
      }
    });

    return {
      success: true,
      pictogram: pictogramData
    };
  } catch (error) {
    console.error('Error generating pictogram:', error);
    throw new Error(`Failed to generate pictogram: ${error.message}`);
  }
};

/**
 * Generate audio for a document summary
 * @param {string} documentId - ID of the document
 * @param {string} text - Text to convert to speech
 * @param {string} language - Language for the audio (default: 'english')
 * @returns {Promise<Object>} - The generated audio data
 */
const generateDocumentAudio = async (documentId, text, language = 'english') => {
  try {
    // Generate speech from the text
    const audioData = await generateSpeech(text, language);

    // Update the document with the audio data
    await Document.findByIdAndUpdate(documentId, {
      'audio': {
        url: audioData.audioUrl,
        duration: audioData.duration,
        language: language,
        generatedAt: new Date(),
        format: audioData.format || 'mp3'
      }
    });

    return {
      success: true,
      audio: audioData
    };
  } catch (error) {
    console.error('Error generating document audio:', error);
    throw new Error(`Failed to generate audio: ${error.message}`);
  }
};

/**
 * Process a document (summary, pictogram, audio)
 * @param {string} documentId - ID of the document to process
 * @param {Object} options - Processing options
 * @returns {Promise<Object>} - The processing results
 */
const processDocument = async (documentId, options = {}) => {
  try {
    const { language = 'english' } = options;

    // 1. Generate the document summary
    const { summary } = await generateDocumentSummary(documentId, language);

    // 2. Generate pictogram
    const { pictogram } = await generateDocumentPictogram(documentId, summary.overview);

    // 3. Generate audio for the summary
    const { audio } = await generateDocumentAudio(documentId, summary.overview, language);

    // 4. Run forensic analysis if not already done
    // This would be handled by the forensic service

    return {
      success: true,
      summary,
      pictogram,
      audio
    };
  } catch (error) {
    console.error('Error processing document:', error);
    throw new Error(`Document processing failed: ${error.message}`);
  }
};

/**
 * Get the full document analysis including summary, pictogram, and audio
 * @param {string} documentId - ID of the document
 * @param {Object} options - Options for the analysis
 * @returns {Promise<Object>} - The complete document analysis
 */
const getDocumentAnalysis = async (documentId, options = {}) => {
  try {
    const { language = 'english', refresh = false } = options;

    // Get the document
    const document = await Document.findById(documentId);
    if (!document) {
      throw new Error('Document not found');
    }

    // If refresh is requested or summary doesn't exist, process the document
    if (refresh || !document.summary?.overview) {
      return await processDocument(documentId, { language });
    }

    // Return the existing analysis
    return {
      success: true,
      summary: {
        ...document.summary.toObject(),
        translatedText: document.summary.translatedText?.get(language) || ''
      },
      pictogram: document.pictogram,
      audio: document.audio,
      forensicReport: document.forensicReport
    };
  } catch (error) {
    console.error('Error getting document analysis:', error);
    throw new Error(`Failed to get document analysis: ${error.message}`);
  }
};

module.exports = {
  generateDocumentSummary,
  generateDocumentPictogram,
  generateDocumentAudio,
  processDocument,
  getDocumentAnalysis
};
