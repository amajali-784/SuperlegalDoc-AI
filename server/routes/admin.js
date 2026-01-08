const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const {
  adminLogin,
  getAllUsers,
  getAllAdvocates,
  getAcceptedCases,
  deleteUser,
  banUser,
  approveAdvocate,
  banAdvocate,
  deleteAdvocate,
  getAdvocateDataset
} = require('../controllers/adminController');

// Admin login (no auth required)
router.post('/login', adminLogin);

// Apply auth middleware to all other routes
// Note: Admin routes can use either admin token (from adminLogin) or user token with admin role
router.use((req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ msg: 'No token, authorization denied' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'superlegaldoc_secret');

    // Allow if admin token (has adminId) or user token with admin role
    if (decoded.adminId || decoded.role === 'admin') {
      req.user = decoded;
      next();
    } else {
      return res.status(403).json({ msg: 'Admin access required' });
    }
  } catch (err) {
    return res.status(401).json({ msg: 'Invalid token' });
  }
});

// Get all users
router.get('/users', getAllUsers);

// Get all advocates
router.get('/advocates', getAllAdvocates);

// Get accepted cases
router.get('/cases/accepted', getAcceptedCases);

// Delete user
router.delete('/users/:userId', deleteUser);

// Ban/Unban user
router.put('/users/:userId/ban', banUser);

// Approve advocate
router.post('/advocates/:userId/approve', approveAdvocate);

// Ban/Unban advocate
router.put('/advocates/:userId/ban', banAdvocate);

// Delete advocate
router.delete('/advocates/:userId', deleteAdvocate);

// Get advocate dataset
router.get('/advocates/dataset', getAdvocateDataset);

module.exports = router;