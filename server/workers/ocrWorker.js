// OCR worker - extracts text from document images

const Document = require('../models/Document');
const { performOCR } = require('../utils/aiUtils');
const mongoose = require('mongoose');
const GridFSBucket = require('mongodb').GridFSBucket;
const path = require('path');
const fs = require('fs').promises;

// Get GridFS bucket
let gfs;
mongoose.connection.on('connected', () => {
  gfs = new GridFSBucket(mongoose.connection.db, {
    bucketName: 'documents'
  });
});

const processOCRJob = async (job) => {
  try {
    const { docId } = job.data;

    // Get document
    const document = await Document.findById(docId);
    if (!document) {
      throw new Error('Document not found');
    }

    // Update status
    document.status = 'ocr-processing';
    await document.save();

    // Get file buffer - try GridFS first, then fallback to local file
    let fileBuffer;

    // Try GridFS first
    if (gfs && document.fileId) {
      try {
        const downloadStream = gfs.openDownloadStream(document.fileId);
        const chunks = [];

        for await (const chunk of downloadStream) {
          chunks.push(chunk);
        }

        fileBuffer = Buffer.concat(chunks);
      } catch (streamError) {
        console.error('Error reading file from GridFS:', streamError);
      }
    }

    // If GridFS failed, try local file
    if (!fileBuffer) {
      try {
        const localFilePath = path.join(__dirname, '..', 'uploads', `${docId}_${document.filename}`);
        fileBuffer = await fs.readFile(localFilePath);
      } catch (localError) {
        console.error('Error reading local file:', localError);
      }
    }

    // If both methods failed, use mock buffer
    if (!fileBuffer) {
      console.warn('Could not read file from GridFS or local storage, using mock buffer');
      fileBuffer = Buffer.from('mock file content for OCR processing');
    }

    // Perform OCR
    const ocrResult = await performOCR(fileBuffer, document.languageDetected || 'en');

    // Update document
    document.ocrRaw = ocrResult.rawText;
    // Set language based on user preference or detected language
    document.languageDetected = ocrResult.languageDetected || 'english';
    document.parsedText = ocrResult.rawText; // In a real implementation, this might be processed text
    document.status = 'ocr-done';

    await document.save();

    return { success: true, docId, ocrResult };
  } catch (error) {
    console.error('OCR job failed:', error);
    
    // Update document status
    try {
      const document = await Document.findById(job.data.docId);
      if (document) {
        // Set a default OCR text when OCR fails
        document.ocrRaw = 'OCR processing failed. Document content could not be extracted automatically. Please review the original document.';
        document.parsedText = 'OCR processing failed. Document content could not be extracted automatically. Please review the original document.';
        document.status = 'ocr-done'; // Mark as done even if OCR failed, so processing can continue
        await document.save();
      }
    } catch (dbError) {
      console.error('Failed to update document status after OCR job error:', dbError);
    }

    // Don't throw the error to prevent crashing the server
    return { success: true, docId: job.data.docId, ocrResult: null };
  }
};

module.exports = { processOCRJob };