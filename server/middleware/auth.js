const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  // Get token from header or query parameter
  let token = null;
  
  // Check for token in header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }
  
  // If no token in header, check query parameter (for file downloads)
  if (!token && req.query.token) {
    token = req.query.token;
  }
  
  // Check if token exists
  if (!token) {
    return res.status(401).json({ msg: 'No token, authorization denied' });
  }
  
  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'superlegaldoc_secret');
    
    // Check if this is an admin route and token has admin role
    if (req.path.includes('/admin/') && decoded.role !== 'admin' && !decoded.adminId) {
      return res.status(403).json({ msg: 'Admin access required' });
    }
    
    // Add user from payload
    req.user = decoded;
    next();
  } catch (err) {
    // Provide more specific error messages
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ msg: 'Token has expired, please log in again' });
    } else if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ msg: 'Invalid token, please log in again' });
    } else {
      return res.status(401).json({ msg: 'Token is not valid' });
    }
  }
}

module.exports = { authMiddleware };