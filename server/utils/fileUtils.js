const crypto = require('crypto');

// Generate SHA256 hash of a file buffer
const generateFileHash = (buffer) => {
  return crypto.createHash('sha256').update(buffer).digest('hex');
};

// Validate file type
const isValidFileType = (mimetype) => {
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/tiff'
  ];
  
  return allowedTypes.includes(mimetype);
};

// Get file extension from mimetype
const getFileExtension = (mimetype) => {
  const extensions = {
    'application/pdf': '.pdf',
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/tiff': '.tiff'
  };
  
  return extensions[mimetype] || '';
};

module.exports = {
  generateFileHash,
  isValidFileType,
  getFileExtension
};