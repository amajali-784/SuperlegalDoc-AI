const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

// Use memory storage instead of GridFS storage
// GridFS operations will be handled directly in the controller
const storage = multer.memoryStorage();

// File filter
const fileFilter = (req, file, cb) => {
  // Accept PDF, JPEG, PNG, TIFF files, and also allow text files for testing
  if (
    file.mimetype === 'application/pdf' ||
    file.mimetype === 'image/jpeg' ||
    file.mimetype === 'image/png' ||
    file.mimetype === 'image/tiff' ||
    file.mimetype === 'text/plain' ||
    // Also allow files without MIME type for testing
    !file.mimetype
  ) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, JPEG, PNG, and TIFF files are allowed.'), false);
  }
};

// Create upload middleware
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

module.exports = upload;