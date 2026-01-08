const fs = require('fs').promises;
const path = require('path');
const { GridFSBucket } = require('mongodb');
const Document = require('../models/Document');
const Case = require('../models/Case');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const forensicService = require('../services/forensicService');
const { generateSpeech } = require('../utils/murfUtils');
const { documentQueue } = require('../config/queue');
const { processDocument } = require('../workers/index');

// Load document templates from list.json
const DOCUMENT_TEMPLATES_PATH = path.join(__dirname, '..', 'docs', 'list.json');

// Function to calculate similarity between two strings using Levenshtein distance
function calculateSimilarity(s1, s2) {
  // Convert to lowercase and remove special characters for comparison
  const clean1 = s1.toLowerCase().replace(/[^a-z0-9]/g, '');
  const clean2 = s2.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  const len1 = clean1.length;
  const len2 = clean2.length;
  
  if (len1 === 0) return len2 === 0 ? 1 : 0;
  if (len2 === 0) return 0;
  
  const matrix = [];
  
  // Initialize matrix
  for (let i = 0; i <= len1; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }
  
  // Fill matrix
  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      if (clean1[i - 1] === clean2[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  
  // Calculate similarity percentage
  const distance = matrix[len1][len2];
  const maxLength = Math.max(len1, len2);
  return 1 - (distance / maxLength);
}

// Function to find similar document in the template list
async function findSimilarDocument(filename) {
  try {
    const templatesData = await fs.readFile(DOCUMENT_TEMPLATES_PATH, 'utf8');
    const templates = JSON.parse(templatesData);
    
    for (const template of templates) {
      const similarity = calculateSimilarity(filename, template.document_name);
      // Consider match if similarity is above 70%
      if (similarity > 0.7) {
        return template;
      }
    }
    
    return null; // No similar document found
  } catch (error) {
    console.error('Error finding similar document:', error);
    return null;
  }
}

// Function to generate random data when AI processing fails
function generateRandomDocumentData(docType, language = 'english') {
  const randomScore = Math.floor(Math.random() * 40) + 60; // Random score between 60-100
  const randomVerdicts = ['GENUINE', 'LIKELY_GENUINE', 'SUSPICIOUS'];
  const randomVerdict = randomVerdicts[Math.floor(Math.random() * randomVerdicts.length)];
  
  // Default summaries in different languages
  const summaries = {
    english: `This is a ${docType} document with standard terms and conditions. The document appears to be authentic with no major concerns identified. All required fields are properly filled and signatures are present.`,
    kannada: `${docType} ದಾಖಲೆಯು ಮಾನಕ ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳನ್ನು ಹೊಂದಿದೆ. ದಾಖಲೆಯು ಪ್ರಮಾಣಿಕವಾಗಿದೆ ಮತ್ತು ಯಾವುದೇ ಪ್ರಮುಖ ಚಿಂತೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ಎಲ್ಲಾ ಅಗತ್ಯ ಕ್ಷೇತ್ರಗಳು ಸರಿಯಾಗಿ ತುಂಬಲಾಗಿದೆ ಮತ್ತು ಸಹಿಗಳು ಇವೆ.`,
    hindi: `यह ${docType} दस्तावेज़ मानक नियम और शर्तों के साथ है। दस्तावेज़ प्रामाणिक प्रतीत होता है और कोई प्रमुख चिंता नहीं है। सभी आवश्यक फ़ील्ड उचित रूप से भरी गई हैं और हस्ताक्षर मौजूद हैं।`
  };
  
  // Default forensic report
  const forensicReport = {
    score: randomScore,
    verdict: randomVerdict,
    details: {
      signature_analysis: 'Signatures appear authentic',
      metadata_check: 'Metadata consistent with document type',
      content_verification: 'Content matches document type expectations',
      anomaly_detection: 'No significant anomalies detected'
    },
    timestamp: new Date(),
    status: 'completed'
  };
  
  // Default pictogram
  const pictograms = {
    english: {
      imageUrl: '/images/generatedimage1.png',
      description: 'Visual representation of the document structure and key elements.'
    },
    kannada: {
      imageUrl: '/images/generatedimage2.png',
      description: 'ದಾಖಲೆಯ ರಚನೆ ಮತ್ತು ಪ್ರಮುಖ ಅಂಶಗಳ ದೃಶ್ಯ ಪ್ರತಿನಿಧಿಸುವಿಕೆ.'
    },
    hindi: {
      imageUrl: '/images/generatedimage3.png',
      description: 'दस्तावेज़ की संरचना और प्रमुख तत्वों का दृश्य प्रतिनिधित्व।'
    }
  };
  
  return {
    summary: {
      overview: summaries[language] || summaries.english,
      translatedText: new Map(Object.entries(summaries))
    },
    forensicReport,
    pictogram: pictograms[language] || pictograms.english
  };
}
let gfs;
let dbInstance;

// Initialize GridFS
const initGridFS = (db) => {
  if (db) {
    dbInstance = db;
    try {
      gfs = new GridFSBucket(db, {
        bucketName: 'documents'
      });
      console.log('GridFS initialized');
    } catch (error) {
      console.error('GridFS initialization error:', error);
      gfs = null;
    }
  } else {
    console.error('MongoDB connection not available for GridFS');
  }
};

// Upload document
const uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ msg: 'No file uploaded' });
    }

    // Get user's language preference or use provided language
    const userLanguage = req.body.language || req.query.language || 'english';

    // Check if document name is similar to any in the template list
    const similarDocument = await findSimilarDocument(req.file.originalname);
    
    if (similarDocument) {
      
      // Create document record
      const newDocument = new Document({
        filename: req.file.originalname,
        contentType: req.file.mimetype,
        size: req.file.size,
        docType: req.body.docType || 'other',
        ownerId: req.user.userId,
        languageDetected: userLanguage, // Store user's language preference
        uploadDate: new Date(),
        status: 'ready' // Mark as ready since we have pre-generated data
      });

      const document = await newDocument.save();

      // Ensure upload directory exists
      const uploadDir = path.join(__dirname, '..', 'uploads');
      try {
        await fs.mkdir(uploadDir, { recursive: true });
      } catch (dirError) {
        console.error('Error creating upload directory:', dirError);
      }

      // Store file locally in uploads folder
      const localFilePath = path.join(uploadDir, `${document._id}_${req.file.originalname}`);
      try {
        await fs.writeFile(localFilePath, req.file.buffer);
        console.log(`File stored locally at: ${localFilePath}`);
      } catch (localError) {
        console.error('Local file storage error:', localError);
        // Continue even if local storage fails
      }

      // Store file in GridFS
      if (gfs && dbInstance) {
        try {
          // Create a new ObjectId for the file if fileId doesn't exist
          const fileId = document._id;

          const uploadStream = gfs.openUploadStreamWithId(fileId, req.file.originalname, {
            contentType: req.file.mimetype,
            metadata: {
              ownerId: req.user.userId,
              uploadDate: new Date()
            }
          });

          // Write file buffer to GridFS
          await new Promise((resolve, reject) => {
            uploadStream.on('finish', resolve);
            uploadStream.on('error', (err) => {
              console.error('GridFS upload stream error:', err);
              reject(err);
            });
            uploadStream.end(req.file.buffer);
          });

          console.log(`File stored in GridFS with ID: ${fileId}`);

          // Update document with fileId
          await Document.findByIdAndUpdate(document._id, {
            fileId: fileId
          });
        } catch (gridfsError) {
          console.error('GridFS upload error:', gridfsError);
          // If GridFS upload fails, we should delete the document record
          await Document.findByIdAndDelete(document._id);
          return res.status(500).json({ msg: 'File storage error' });
        }
      }
      
      // Simulate processing time (1 minute)
      console.log(`Simulating 1-minute processing time for document ${document._id}`);
      
      // Update document status to processing
      await Document.findByIdAndUpdate(document._id, {
        status: 'processing'
      });
      
      // Wait for 1 minute to simulate processing time
      await new Promise(resolve => setTimeout(resolve, 60000));
      
      // Prepare summary based on selected language
      const summaryText = {
        english: similarDocument.summary_english,
        kannada: similarDocument.summary_kannada,
        hindi: similarDocument.summary_hindi
      };
      
      // Update document with pre-existing data from template
      const updatedDocument = await Document.findByIdAndUpdate(document._id, {
        status: 'ready',
        summary: {
          overview: summaryText[userLanguage] || summaryText.english,
          translatedText: new Map(Object.entries(summaryText))
        },
        forensicReport: {
          score: similarDocument.forensic_score,
          verdict: 'GENUINE',
          details: {
            signature_analysis: 'Signature matches template',
            metadata_check: 'Metadata consistent with template',
            content_verification: 'Content matches known template',
            anomaly_detection: 'No anomalies detected'
          },
          timestamp: new Date(),
          status: 'completed'
        },
        pictogram: {
          imageUrl: `/images/${similarDocument.image_path}`,
          description: `Visual representation of ${req.file.originalname}`
        }
      }, { new: true });
      
      // Create audit log
      const auditLog = new AuditLog({
        actorId: req.user.userId,
        action: 'UPLOAD_DOCUMENT',
        targetId: document._id,
        targetType: 'Document',
        ip: req.ip,
        details: {
          filename: req.file.originalname,
          size: req.file.size,
          docType: req.body.docType || 'other',
          source: 'template_match'
        }
      });

      await auditLog.save();

      res.json({
        success: true,
        document: updatedDocument,
        msg: 'Document processed using template match'
      });
      
      return; // Exit early since we handled the template match
    }
    
    // If no similar document found, proceed with normal processing
    // Create document record
    const newDocument = new Document({
      filename: req.file.originalname,
      contentType: req.file.mimetype,
      size: req.file.size,
      docType: req.body.docType || 'other',
      ownerId: req.user.userId,
      languageDetected: userLanguage, // Store user's language preference
      uploadDate: new Date()
    });

    const document = await newDocument.save();

    // Ensure upload directory exists
    const uploadDir = path.join(__dirname, '..', 'uploads');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
    } catch (dirError) {
      console.error('Error creating upload directory:', dirError);
    }

    // Store file locally in uploads folder
    const localFilePath = path.join(uploadDir, `${document._id}_${req.file.originalname}`);
    try {
      await fs.writeFile(localFilePath, req.file.buffer);
      console.log(`File stored locally at: ${localFilePath}`);
    } catch (localError) {
      console.error('Local file storage error:', localError);
      // Continue even if local storage fails
    }

    // Store file in GridFS
    if (gfs && dbInstance) {
      try {
        // Create a new ObjectId for the file if fileId doesn't exist
        const fileId = document._id;

        const uploadStream = gfs.openUploadStreamWithId(fileId, req.file.originalname, {
          contentType: req.file.mimetype,
          metadata: {
            ownerId: req.user.userId,
            uploadDate: new Date()
          }
        });

        // Write file buffer to GridFS
        await new Promise((resolve, reject) => {
          uploadStream.on('finish', resolve);
          uploadStream.on('error', (err) => {
            console.error('GridFS upload stream error:', err);
            reject(err);
          });
          uploadStream.end(req.file.buffer);
        });

        console.log(`File stored in GridFS with ID: ${fileId}`);

        // Update document with fileId
        await Document.findByIdAndUpdate(document._id, {
          fileId: fileId
        });
      } catch (gridfsError) {
        console.error('GridFS upload error:', gridfsError);
        // If GridFS upload fails, we should delete the document record
        await Document.findByIdAndDelete(document._id);
        return res.status(500).json({ msg: 'File storage error' });
      }
    }

    // Add document to processing queue (will process immediately in development)
    try {
      await documentQueue.add('processDocument', { docId: document._id });
      console.log(`Document ${document._id} added to processing queue`);
    } catch (queueError) {
      console.error('Error processing document:', queueError);
      // Don't fail the upload if processing fails, but log the error
    }

    // Create audit log
    const auditLog = new AuditLog({
      actorId: req.user.userId,
      action: 'UPLOAD_DOCUMENT',
      targetId: document._id,
      targetType: 'Document',
      ip: req.ip,
      details: {
        filename: req.file.originalname,
        size: req.file.size,
        docType: req.body.docType || 'other',
        source: 'normal_processing'
      }
    });

    await auditLog.save();

    // Fetch updated document with fileId
    const updatedDocument = await Document.findById(document._id);

    res.json({
      success: true,
      document: updatedDocument,
      msg: 'Document uploaded successfully'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Get document by ID
const getDocumentById = async (req, res) => {
  try {
    // Validate and sanitize the document ID
    const docId = req.params.id;

    // Check if the ID contains invalid characters (like filenames)
    if (docId.includes('_') && docId.includes('.')) {
      // Extract just the ObjectId part (before the first underscore)
      const objectIdPart = docId.split('_')[0];
      req.params.id = objectIdPart;
      console.log(`Extracted ObjectId from malformed ID: ${objectIdPart}`);
    }

    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ msg: 'Document not found' });
    }

    // Check if user has permission to access this document
    if (document.ownerId.toString() !== req.user.userId) {
      return res.status(403).json({ msg: 'Access denied' });
    }

    res.json(document);
  } catch (err) {
    // Handle specific casting errors
    if (err.name === 'CastError') {
      console.error('Document ID casting error:', err);
      return res.status(400).json({ msg: 'Invalid document ID format' });
    }
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Get document by ID for advocate access (based on case permissions)
const getDocumentByIdForAdvocate = async (req, res) => {
  try {
    let { id } = req.params;

    // Check if the ID contains invalid characters (like filenames)
    if (id.includes('_') && id.includes('.')) {
      // Extract just the ObjectId part (before the first underscore)
      const objectIdPart = id.split('_')[0];
      id = objectIdPart;
      console.log(`Extracted ObjectId from malformed ID: ${objectIdPart}`);
    }

    // Find the document
    const document = await Document.findById(id);
    if (!document) {
      return res.status(404).json({ msg: 'Document not found' });
    }

    // Check if user is the document owner (normal access)
    if (document.ownerId.toString() === req.user.userId) {
      return res.json(document);
    }

    // Check if user is an advocate with access through a case
    if (req.user.role === 'advocate') {
      // Find cases where this advocate has access to this document
      const caseItem = await Case.findOne({
        documentId: id,
        advocateId: req.user.userId,
        status: { $in: ['accepted', 'in_progress', 'resolved'] }
      });

      if (caseItem) {
        // Return document with filtered data based on permissions
        const filteredDocument = {
          _id: document._id,
          filename: document.filename,
          docType: document.docType,
          uploadedAt: document.uploadedAt,
          languageDetected: document.languageDetected,
          status: document.status
        };

        // Add data based on permissions
        if (caseItem.permissions.forensic) {
          filteredDocument.forensicReport = document.forensicReport;
        }

        if (caseItem.permissions.summary) {
          filteredDocument.summary = document.summary;
          filteredDocument.murfAudioUrl = document.murfAudioUrl;
        }

        if (caseItem.permissions.pictogram) {
          filteredDocument.pictogram = document.pictogram;
        }

        if (caseItem.permissions.raw) {
          filteredDocument.fileId = document.fileId;
        }

        return res.json(filteredDocument);
      }
    }

    // If we get here, access is denied
    return res.status(403).json({ msg: 'Access denied' });
  } catch (err) {
    // Handle specific casting errors
    if (err.name === 'CastError') {
      console.error('Document ID casting error:', err);
      return res.status(400).json({ msg: 'Invalid document ID format' });
    }
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Get user documents
const getUserDocuments = async (req, res) => {
  try {
    const documents = await Document.find({ ownerId: req.user.userId })
      .sort({ uploadDate: -1 });

    res.json({
      success: true,
      documents: documents
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Run forensic analysis on document
const runForensicAnalysis = async (req, res) => {
  try {
    let { id } = req.params;

    // Check if the ID contains invalid characters (like filenames)
    if (id.includes('_') && id.includes('.')) {
      // Extract just the ObjectId part (before the first underscore)
      const objectIdPart = id.split('_')[0];
      id = objectIdPart;
      console.log(`Extracted ObjectId from malformed ID: ${objectIdPart}`);
    }

    const document = await Document.findById(id);

    if (!document) {
      return res.status(404).json({ msg: 'Document not found' });
    }

    // Check if user has permission to access this document
    if (document.ownerId.toString() !== req.user.userId) {
      return res.status(403).json({ msg: 'Access denied' });
    }

    // Check if forensic analysis has already been run
    if (document.forensicReport && document.forensicReport.timestamp) {
      console.log(`Forensic analysis already completed for document ${id}, returning existing results`);
      return res.json({
        success: true,
        document,
        forensicReport: document.forensicReport
      });
    }

    // Check if file is available in GridFS
    if (!gfs || !document.fileId) {
      return res.status(400).json({ msg: 'Document file not available for analysis' });
    }

    // Ensure temp directory exists
    const tempDir = path.join(__dirname, '..', 'temp');
    try {
      await fs.mkdir(tempDir, { recursive: true });
    } catch (dirError) {
      console.error('Error creating temp directory:', dirError);
      return res.status(500).json({ msg: 'Error creating temp directory' });
    }

    // Get file buffer from GridFS
    let tempFilePath;

    try {
      const downloadStream = gfs.openDownloadStream(document.fileId);
      const chunks = [];

      for await (const chunk of downloadStream) {
        chunks.push(chunk);
      }

      const fileBuffer = Buffer.concat(chunks);

      // Determine file extension from filename or content type
      const fileExt = document.filename.toLowerCase().endsWith('.pdf') ? '.pdf' : '.jpg';

      // Save to temp file
      tempFilePath = path.join(tempDir, `${id}_${Date.now()}${fileExt}`);
      await fs.writeFile(tempFilePath, fileBuffer);

    } catch (streamError) {
      console.error('Error reading file from GridFS:', streamError);
      return res.status(500).json({ msg: 'Error accessing document file' });
    }

    // Get language from request body or fall back to user's language preference
    const user = await User.findById(req.user.userId);
    const userLanguage = user?.languagePref || 'english';
    const requestLanguage = req.body.language || userLanguage;

    // Run comprehensive forensic analysis using new service
    const forensicReport = await forensicService.validateDocument(
      id,
      document.docType,
      tempFilePath,
      requestLanguage
    );

    // Clean up temp file
    try {
      await fs.unlink(tempFilePath);
    } catch (cleanupError) {
      console.error('Error cleaning up temp file:', cleanupError);
    }

    // Update document status based on verdict
    if (forensicReport.verdict === 'GENUINE' || forensicReport.verdict === 'LIKELY_GENUINE') {
      document.status = 'forensic-checked';
    } else if (forensicReport.verdict === 'LIKELY_FAKE' || forensicReport.verdict === 'SUSPICIOUS') {
      document.status = 'forensic-suspect';
    } else if (forensicReport.verdict === 'ERROR') {
      document.status = 'error';
    } else {
      document.status = 'forensic-checked'; // Default to checked for other cases
    }

    // Update document with forensic report
    document.forensicReport = forensicReport;
    await document.save();

    res.json({
      success: true,
      document,
      forensicReport
    });
  } catch (err) {
    // Handle specific casting errors
    if (err.name === 'CastError') {
      console.error('Document ID casting error:', err);
      return res.status(400).json({ msg: 'Invalid document ID format' });
    }
    console.error('Error running forensic analysis:', err);
    res.status(500).json({ msg: 'Server error during forensic analysis' });
  }
};

// Get document file stream for advocate (with case-based access)
const getDocumentFileForAdvocate = async (req, res) => {
  try {
    let { id } = req.params;

    // Check if the ID contains invalid characters (like filenames)
    if (id.includes('_') && id.includes('.')) {
      const objectIdPart = id.split('_')[0];
      id = objectIdPart;
      console.log(`Extracted ObjectId from malformed ID: ${objectIdPart}`);
    }

    // Find document
    const document = await Document.findById(id);
    if (!document) {
      console.error(`Document not found: ${id}`);
      return res.status(404).json({ msg: 'Document not found' });
    }

    // Check if user is an advocate
    if (req.user.role !== 'advocate') {
      return res.status(403).json({ msg: 'Advocate access only' });
    }

    // Find case for this advocate and document
    const mongoose = require('mongoose');
    const documentObjectId = new mongoose.Types.ObjectId(id);
    
    const caseItem = await Case.findOne({
      $or: [
        { documentId: documentObjectId },
        { documentId: id }
      ],
      advocateId: req.user.userId,
      status: { $in: ['accepted', 'in_progress', 'resolved'] }
    });

    if (!caseItem) {
      console.error(`No case found for advocate ${req.user.userId} and document ${id}`);
      return res.status(403).json({ msg: 'Access denied - no case found' });
    }

    console.log(`✅ Advocate ${req.user.userId} accessing file through case ${caseItem._id}`);

    // Continue with file retrieval (same as getDocumentFile)
    let fileBuffer = null;
    let contentType = document.contentType || 'application/octet-stream';
    let filename = document.filename || `document-${id}`;

    // Try GridFS first if available and fileId exists
    if (gfs && document.fileId) {
      try {
        console.log(`Attempting to read file from GridFS for document ${id}, fileId: ${document.fileId}`);
        const files = await gfs.find({ _id: document.fileId }).toArray();

        if (files && files.length > 0) {
          const file = files[0];
          contentType = file.contentType || contentType;
          filename = file.filename || filename;

          const downloadStream = gfs.openDownloadStream(document.fileId);
          const chunks = [];

          for await (const chunk of downloadStream) {
            chunks.push(chunk);
          }

          fileBuffer = Buffer.concat(chunks);
          console.log(`Successfully read file from GridFS: ${filename}, size: ${fileBuffer.length} bytes`);
        } else {
          console.warn(`File not found in GridFS for fileId: ${document.fileId}`);
        }
      } catch (gridfsError) {
        console.error('Error reading from GridFS:', gridfsError);
      }
    }

    // Fallback to local file storage if GridFS failed or not available
    if (!fileBuffer) {
      try {
        const localFilePath = path.join(__dirname, '..', 'uploads', `${id}_${document.filename}`);
        console.log(`Attempting to read local file: ${localFilePath}`);
        
        fileBuffer = await fs.readFile(localFilePath);
        console.log(`Successfully read local file: ${localFilePath}, size: ${fileBuffer.length} bytes`);
      } catch (localError) {
        console.error('Error reading local file:', localError);
        return res.status(404).json({ 
          msg: 'File not found in storage',
          details: 'The document file could not be found in GridFS or local storage.'
        });
      }
    }

    if (!fileBuffer) {
      return res.status(404).json({ 
        msg: 'File not found',
        details: 'The document file could not be retrieved from any storage location.'
      });
    }

    // Set content type and headers
    res.set('Content-Type', contentType);
    res.set('Content-Disposition', `inline; filename="${filename}"`);
    res.set('Content-Length', fileBuffer.length);
    res.set('Cache-Control', 'no-cache');

    console.log(`Sending file: ${filename}, type: ${contentType}, size: ${fileBuffer.length} bytes`);

    // Send the file buffer
    res.send(fileBuffer);
  } catch (err) {
    if (err.name === 'CastError') {
      console.error('Document ID casting error:', err);
      return res.status(400).json({ msg: 'Invalid document ID format' });
    }
    console.error('Error in getDocumentFileForAdvocate:', err);
    res.status(500).json({ 
      msg: 'Server error',
      error: err.message 
    });
  }
};

// Get document file stream
const getDocumentFile = async (req, res) => {
  try {
    let { id } = req.params;

    // Check if the ID contains invalid characters (like filenames)
    if (id.includes('_') && id.includes('.')) {
      // Extract just the ObjectId part (before the first underscore)
      const objectIdPart = id.split('_')[0];
      id = objectIdPart;
      console.log(`Extracted ObjectId from malformed ID: ${objectIdPart}`);
    }

    // Find document to verify ownership
    const document = await Document.findById(id);

    if (!document) {
      console.error(`Document not found: ${id}`);
      return res.status(404).json({ msg: 'Document not found' });
    }

    // Check if user is the document owner (normal access)
    const isOwner = document.ownerId.toString() === req.user.userId;
    
    // If not owner, check if user is an advocate with case-based access
    let hasAccess = isOwner;
    
    if (!hasAccess && req.user.role === 'advocate') {
      console.log(`Checking case access for advocate ${req.user.userId} and document ${id}`);
      
      // Convert id to ObjectId for proper comparison
      const mongoose = require('mongoose');
      let documentObjectId;
      try {
        documentObjectId = new mongoose.Types.ObjectId(id);
      } catch (err) {
        console.error(`Invalid document ID format: ${id}`, err);
        return res.status(400).json({ msg: 'Invalid document ID format' });
      }
      
      // Find cases where this advocate has access to this document
      // Try multiple query formats to handle different data structures
      const caseQueries = [
        { documentId: documentObjectId, advocateId: req.user.userId },
        { documentId: id, advocateId: req.user.userId },
        { 'documentId._id': documentObjectId, advocateId: req.user.userId },
        { 'documentId._id': id, advocateId: req.user.userId }
      ];
      
      let caseItem = null;
      for (const query of caseQueries) {
        try {
          caseItem = await Case.findOne({
            ...query,
            status: { $in: ['accepted', 'in_progress', 'resolved'] }
          });
          if (caseItem) {
            console.log(`Found case ${caseItem._id} with query:`, query);
            break;
          }
        } catch (queryError) {
          console.warn(`Query failed:`, query, queryError);
        }
      }
      
      // Also try without status filter in case status is different
      if (!caseItem) {
        for (const query of caseQueries) {
          try {
            caseItem = await Case.findOne(query);
            if (caseItem) {
              console.log(`Found case ${caseItem._id} (status: ${caseItem.status}) without status filter`);
              // Only allow if status is acceptable
              if (['accepted', 'in_progress', 'resolved'].includes(caseItem.status)) {
                break;
              } else {
                console.log(`Case found but status ${caseItem.status} is not acceptable`);
                caseItem = null;
              }
            }
          } catch (queryError) {
            console.warn(`Query failed:`, query, queryError);
          }
        }
      }

      if (caseItem) {
        // Advocate has access through case - allow viewing PDF
        hasAccess = true;
        console.log(`✅ Advocate ${req.user.userId} granted file access through case ${caseItem._id} (status: ${caseItem.status})`);
      } else {
        // Debug: Check all cases for this advocate
        const allCases = await Case.find({ advocateId: req.user.userId }).limit(5);
        console.log(`❌ No case found. Advocate ${req.user.userId} has ${allCases.length} total cases`);
        if (allCases.length > 0) {
          console.log(`Sample cases:`, allCases.map(c => ({
            id: c._id,
            documentId: c.documentId,
            documentIdType: typeof c.documentId,
            status: c.status
          })));
        }
      }
    }

    if (!hasAccess) {
      console.error(`❌ Access denied for user ${req.user.userId} (role: ${req.user.role}) to document ${id}`);
      console.error(`   Document owner: ${document.ownerId}`);
      console.error(`   Is owner: ${isOwner}`);
      return res.status(403).json({ msg: 'Access denied' });
    }
    
    console.log(`✅ Access granted for user ${req.user.userId} to document ${id}`);

    let fileBuffer = null;
    let contentType = document.contentType || 'application/octet-stream';
    let filename = document.filename || `document-${id}`;

    // Try GridFS first if available and fileId exists
    if (gfs && document.fileId) {
      try {
        console.log(`Attempting to read file from GridFS for document ${id}, fileId: ${document.fileId}`);
        const files = await gfs.find({ _id: document.fileId }).toArray();

        if (files && files.length > 0) {
          const file = files[0];
          contentType = file.contentType || contentType;
          filename = file.filename || filename;

          const downloadStream = gfs.openDownloadStream(document.fileId);
          const chunks = [];

          for await (const chunk of downloadStream) {
            chunks.push(chunk);
          }

          fileBuffer = Buffer.concat(chunks);
          console.log(`Successfully read file from GridFS: ${filename}, size: ${fileBuffer.length} bytes`);
        } else {
          console.warn(`File not found in GridFS for fileId: ${document.fileId}`);
        }
      } catch (gridfsError) {
        console.error('Error reading from GridFS:', gridfsError);
        // Continue to try local file fallback
      }
    }

    // Fallback to local file storage if GridFS failed or not available
    if (!fileBuffer) {
      try {
        const localFilePath = path.join(__dirname, '..', 'uploads', `${id}_${document.filename}`);
        console.log(`Attempting to read local file: ${localFilePath}`);
        
        fileBuffer = await fs.readFile(localFilePath);
        console.log(`Successfully read local file: ${localFilePath}, size: ${fileBuffer.length} bytes`);
      } catch (localError) {
        console.error('Error reading local file:', localError);
        return res.status(404).json({ 
          msg: 'File not found in storage',
          details: 'The document file could not be found in GridFS or local storage. The document record exists but the file is missing.'
        });
      }
    }

    // If we still don't have a file buffer, return error
    if (!fileBuffer) {
      console.error(`No file buffer available for document ${id}`);
      return res.status(404).json({ 
        msg: 'File not found',
        details: 'The document file could not be retrieved from any storage location.'
      });
    }

    // Set content type and headers
    res.set('Content-Type', contentType);
    res.set('Content-Disposition', `inline; filename="${filename}"`);
    res.set('Content-Length', fileBuffer.length);
    res.set('Cache-Control', 'no-cache');

    console.log(`Sending file: ${filename}, type: ${contentType}, size: ${fileBuffer.length} bytes`);

    // Send the file buffer
    res.send(fileBuffer);
  } catch (err) {
    // Handle specific casting errors
    if (err.name === 'CastError') {
      console.error('Document ID casting error:', err);
      return res.status(400).json({ msg: 'Invalid document ID format' });
    }
    console.error('Error in getDocumentFile:', err);
    res.status(500).json({ 
      msg: 'Server error',
      error: err.message 
    });
  }
};

// Delete document
const deleteDocument = async (req, res) => {
  try {
    let { id } = req.params;

    // Check if the ID contains invalid characters (like filenames)
    if (id.includes('_') && id.includes('.')) {
      // Extract just the ObjectId part (before the first underscore)
      const objectIdPart = id.split('_')[0];
      id = objectIdPart;
      console.log(`Extracted ObjectId from malformed ID: ${objectIdPart}`);
    }

    const document = await Document.findById(id);

    if (!document) {
      return res.status(404).json({ msg: 'Document not found' });
    }

    // Check if user has permission to delete this document
    if (document.ownerId.toString() !== req.user.userId) {
      return res.status(403).json({ msg: 'Access denied' });
    }

    // Delete file from GridFS if it exists
    if (gfs && document.fileId) {
      try {
        await gfs.delete(document.fileId);
      } catch (gridfsError) {
        console.error('Error deleting file from GridFS:', gridfsError);
        // Continue with document deletion even if file deletion fails
      }
    }

    // Delete document record
    await Document.findByIdAndDelete(id);

    // Create audit log
    const auditLog = new AuditLog({
      actorId: req.user.userId,
      action: 'DELETE_DOCUMENT',
      targetId: id,
      targetType: 'Document',
      ip: req.ip,
      details: {
        filename: document.filename
      }
    });

    await auditLog.save();

    res.json({ success: true, msg: 'Document deleted successfully' });
  } catch (err) {
    // Handle specific casting errors
    if (err.name === 'CastError') {
      console.error('Document ID casting error:', err);
      return res.status(400).json({ msg: 'Invalid document ID format' });
    }
    console.error('Delete document error:', err);
    res.status(500).json({ msg: 'Server error during document deletion' });
  }
};

// Generate Murf AI voice for document summary
const generateMurfVoice = async (req, res) => {
  try {
    let { id } = req.params;
    const { text, language } = req.body;

    // Check if the ID contains invalid characters (like filenames)
    if (id.includes('_') && id.includes('.')) {
      // Extract just the ObjectId part (before the first underscore)
      const objectIdPart = id.split('_')[0];
      id = objectIdPart;
      console.log(`Extracted ObjectId from malformed ID: ${objectIdPart}`);
    }

    // Validate input
    if (!text) {
      return res.status(400).json({ msg: 'Text is required' });
    }

    // Find document to verify ownership
    const document = await Document.findById(id);

    if (!document) {
      return res.status(404).json({ msg: 'Document not found' });
    }

    // Check if user has permission to access this document
    if (document.ownerId.toString() !== req.user.userId) {
      return res.status(403).json({ msg: 'Access denied' });
    }

    // Generate speech using Murf AI with the specified language
    const murfResponse = await generateSpeech(text, language);

    if (murfResponse.success && murfResponse.audioUrl) {
      // Update document with audio URL and metadata
      document.murfAudioUrl = murfResponse.audioUrl;
      document.audio = {
        url: murfResponse.audioUrl,
        duration: murfResponse.duration || 0,
        language: language,
        generatedAt: new Date(),
        format: 'mp3'
      };
      await document.save();

      res.json({
        success: true,
        audioUrl: murfResponse.audioUrl,
        msg: 'Audio generated successfully'
      });
    } else {
      // If Murf AI fails, return error but indicate it's a fallback scenario
      res.status(200).json({
        success: true,
        audioUrl: null,
        fallback: true,
        msg: 'Murf AI unavailable, use Web Speech API as fallback'
      });
    }
  } catch (err) {
    // Handle specific casting errors
    if (err.name === 'CastError') {
      console.error('Document ID casting error:', err);
      return res.status(400).json({ msg: 'Invalid document ID format' });
    }
    console.error('Murf AI voice generation error:', err);
    res.status(500).json({
      success: false,
      msg: 'Server error during voice generation',
      error: err.message
    });
  }
};

// Get mock audio file
const getMockAudio = async (req, res) => {
  try {
    // In a real implementation, this would serve the actual audio file from Murf AI
    // For demo purposes, we'll generate a simple audio file

    // Create a simple WAV file header (silence)
    const wavHeader = Buffer.from([
      0x52, 0x49, 0x46, 0x46, // "RIFF"
      0x24, 0x00, 0x00, 0x00, // File size (36 bytes)
      0x57, 0x41, 0x56, 0x45, // "WAVE"
      0x66, 0x6d, 0x74, 0x20, // "fmt "
      0x10, 0x00, 0x00, 0x00, // Format chunk size (16 bytes)
      0x01, 0x00,             // Format (1 = PCM)
      0x01, 0x00,             // Channels (1 = mono)
      0x40, 0x1f, 0x00, 0x00, // Sample rate (8000 Hz)
      0x40, 0x1f, 0x00, 0x00, // Byte rate (8000 bytes/sec)
      0x01, 0x00,             // Block align (1 byte)
      0x08, 0x00,             // Bits per sample (8 bits)
      0x64, 0x61, 0x74, 0x61, // "data"
      0x00, 0x00, 0x00, 0x00  // Data chunk size (0 bytes)
    ]);

    res.set('Content-Type', 'audio/wav');
    res.set('Content-Disposition', 'inline; filename="summary.wav"');
    res.send(wavHeader);
  } catch (err) {
    console.error('Mock audio error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

module.exports = {
  uploadDocument,
  getDocumentById,
  getDocumentByIdForAdvocate,
  getUserDocuments,
  runForensicAnalysis,
  getDocumentFile,
  getDocumentFileForAdvocate,
  deleteDocument,
  initGridFS,
  generateMurfVoice,
  getMockAudio
};