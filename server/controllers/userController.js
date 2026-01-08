const User = require('../models/User');

// Get current user profile
const getCurrentUser = async (req, res) => {
  try {
    // Get user from database (exclude password)
    const user = await User.findById(req.user.userId).select('-passwordHash');
    
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }
    
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      languagePref: user.languagePref,
      licenseNumber: user.licenseNumber
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

module.exports = {
  getCurrentUser
};