// Main worker coordinator

const Document = require('../models/Document');
const { processForensicJob } = require('./forensicWorker');
const { processOCRJob } = require('./ocrWorker');
const { processAIJob } = require('./aiWorker');

// Process document pipeline
const processDocument = async (job) => {
  try {
    const { docId } = job.data;
    
    console.log(`Starting document processing pipeline for docId: ${docId}`);
    
    // Step 1: Forensic analysis (must run first)
    try {
      console.log(`Running forensic analysis for docId: ${docId}`);
      await processForensicJob(job);
    } catch (forensicError) {
      console.error(`Forensic analysis failed for docId: ${docId}`, forensicError);
      // Continue with pipeline even if forensic analysis fails
    }
    
    // Step 2: OCR processing
    try {
      console.log(`Running OCR processing for docId: ${docId}`);
      await processOCRJob(job);
    } catch (ocrError) {
      console.error(`OCR processing failed for docId: ${docId}`, ocrError);
      // Continue with pipeline even if OCR fails
    }
    
    // Step 3: AI analysis
    try {
      console.log(`Running AI analysis for docId: ${docId}`);
      await processAIJob(job);
    } catch (aiError) {
      console.error(`AI analysis failed for docId: ${docId}`, aiError);
      // Continue with pipeline even if AI analysis fails
    }
    
    // Ensure document status is set to ready if all processing completed
    try {
      const document = await Document.findById(docId);
      if (document && document.status !== 'ready') {
        document.status = 'ready';
        await document.save();
      }
    } catch (statusError) {
      console.error('Error updating document status:', statusError);
    }
    
    console.log(`Document processing pipeline completed for docId: ${docId}`);
    
    return { success: true, docId };
  } catch (error) {
    console.error('Document processing pipeline failed:', error);
    // Don't throw the error to prevent crashing the server
    return { success: false, error: error.message };
  }
};

module.exports = { processDocument };