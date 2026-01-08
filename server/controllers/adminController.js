const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AdvocateProfile = require('../models/AdvocateProfile');
const Admin = require('../models/Admin');
const Case = require('../models/Case');
const fs = require('fs').promises;
const path = require('path');

// Admin login
const adminLogin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ msg: 'Please enter username and password' });
    }

    // Find admin
    const admin = await Admin.findOne({ username });
    if (!admin) {
      return res.status(401).json({ success: false, msg: 'Invalid credentials' });
    }

    // Validate password
    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, msg: 'Invalid credentials' });
    }

    // Create token
    const token = jwt.sign(
      { adminId: admin._id, role: 'admin' },
      process.env.JWT_SECRET || 'superlegaldoc_secret',
      { expiresIn: '8h' }
    );

    res.json({
      success: true,
      token,
      admin: {
        id: admin._id,
        username: admin.username
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Get all users
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ role: 'user' })
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      users
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Get all advocates
const getAllAdvocates = async (req, res) => {
  try {
    const advocates = await User.find({ role: 'advocate' })
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    // Populate advocate profiles
    const advocatesWithProfiles = await Promise.all(
      advocates.map(async (advocate) => {
        const profile = await AdvocateProfile.findOne({ userId: advocate._id });
        return {
          ...advocate.toObject(),
          profile: profile || null
        };
      })
    );

    res.json({
      success: true,
      advocates: advocatesWithProfiles
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Delete user
const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    // Delete advocate profile if exists
    if (user.role === 'advocate') {
      await AdvocateProfile.deleteOne({ userId: user._id });
    }

    await User.findByIdAndDelete(userId);

    res.json({
      success: true,
      msg: 'User deleted successfully'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Ban/Unban user
const banUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { banned } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    user.banned = banned;
    await user.save();

    res.json({
      success: true,
      msg: banned ? 'User banned successfully' : 'User unbanned successfully',
      user
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Get dataset for advocate verification
const getAdvocateDataset = async (req, res) => {
  try {
    const datasetPath = path.join(__dirname, '../dataset.json');
    
    // Check if file exists first
    try {
      await fs.access(datasetPath);
    } catch (accessErr) {
      console.error('Dataset file not found:', datasetPath);
      return res.status(404).json({ 
        success: false, 
        msg: 'Dataset file not found' 
      });
    }
    
    const datasetContent = await fs.readFile(datasetPath, 'utf8');
    const dataset = JSON.parse(datasetContent);
    
    res.json({
      success: true,
      dataset
    });
  } catch (err) {
    console.error('Error reading dataset:', err);
    if (err instanceof SyntaxError) {
      // JSON parsing error
      res.status(500).json({ 
        success: false, 
        msg: 'Dataset file format error' 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        msg: 'Server error reading dataset' 
      });
    }
  }
};

// Approve advocate with dataset verification
const approveAdvocate = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user || user.role !== 'advocate') {
      return res.status(404).json({ msg: 'Advocate not found' });
    }

    // Get the dataset to verify the advocate
    const datasetPath = path.join(__dirname, '../dataset.json');
    const datasetContent = await fs.readFile(datasetPath, 'utf8');
    const dataset = JSON.parse(datasetContent);
    
    // Check if the license number matches any in the dataset
    const licenseNumber = user.licenseNumber;
    const matchingRecord = dataset.records.find(record => 
      record.enroll_no_uttar_pradesh === licenseNumber || record.enroll_no_uttarakhand === licenseNumber
    );
    
    if (!matchingRecord) {
      return res.status(400).json({ 
        success: false,
        msg: `License number ${licenseNumber} not found in dataset. Cannot approve advocate.` 
      });
    }
    
    // If match found, approve the advocate
    user.verified = true;
    await user.save();

    // Update advocate profile
    const profile = await AdvocateProfile.findOne({ userId: user._id });
    if (profile) {
      profile.verified = true;
      await profile.save();
    }

    res.json({
      success: true,
      msg: 'Advocate approved successfully',
      user,
      matchingRecord
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Ban advocate
const banAdvocate = async (req, res) => {
  try {
    const { userId } = req.params;
    const { banned } = req.body;

    const user = await User.findById(userId);
    if (!user || user.role !== 'advocate') {
      return res.status(404).json({ msg: 'Advocate not found' });
    }

    user.banned = banned;
    await user.save();

    res.json({
      success: true,
      msg: banned ? 'Advocate banned successfully' : 'Advocate unbanned successfully',
      user
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Get accepted cases
const getAcceptedCases = async (req, res) => {
  try {
    const cases = await Case.find({ status: 'accepted' })
      .populate('documentId', 'filename docType')
      .populate('userId', 'name email')
      .populate('advocateId', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      cases
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Delete advocate
const deleteAdvocate = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user || user.role !== 'advocate') {
      return res.status(404).json({ msg: 'Advocate not found' });
    }

    // Delete advocate profile
    await AdvocateProfile.deleteOne({ userId: user._id });

    // Delete user
    await User.findByIdAndDelete(userId);

    res.json({
      success: true,
      msg: 'Advocate deleted successfully'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

module.exports = {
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
};
