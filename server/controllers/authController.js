const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Register user
const registerUser = async (req, res) => {
  try {
    const { 
      name, 
      email, 
      phone, 
      password, 
      confirmPassword, 
      role, 
      languagePref, 
      licenseNumber,
      city,
      state,
      country,
      pincode,
      specialization
    } = req.body;

    // Validation
    if (!name || !email || !phone || !password || !confirmPassword || !city || !state || !pincode) {
      return res.status(400).json({ msg: 'Please enter all required fields' });
    }

    // Name validation (min 3 characters)
    if (name.trim().length < 3) {
      return res.status(400).json({ msg: 'Name must be at least 3 characters' });
    }

    // Email validation (.com only)
    if (!email.endsWith('.com')) {
      return res.status(400).json({ msg: 'Email must end with .com' });
    }

    // Phone validation (Indian +91 with 10 digits)
    const phoneRegex = /^\+91[6-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({ msg: 'Phone must be in format +91XXXXXXXXXX (10 digits after +91)' });
    }

    // Password validation (critical/strong)
    if (password.length < 8) {
      return res.status(400).json({ msg: 'Password must be at least 8 characters' });
    }
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      return res.status(400).json({ msg: 'Password must contain at least one uppercase letter, one lowercase letter, and one number' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ msg: 'Passwords do not match' });
    }

    // Advocate-specific validation
    if (role === 'advocate') {
      if (!licenseNumber) {
        return res.status(400).json({ msg: 'License number is required for advocates' });
      }
      if (!specialization) {
        return res.status(400).json({ msg: 'Specialization is required for advocates' });
      }
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ msg: 'User already exists with this email' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone,
      passwordHash,
      role: role || 'user',
      languagePref: languagePref || 'english',
      city,
      state,
      country: country || 'India',
      pincode,
      verified: role === 'advocate' ? false : true, // Advocates need admin approval
      licenseNumber: role === 'advocate' ? licenseNumber : undefined
    });

    // Save user
    const savedUser = await user.save();

    // Create advocate profile if advocate
    if (role === 'advocate') {
      const AdvocateProfile = require('../models/AdvocateProfile');
      const advocateProfile = new AdvocateProfile({
        userId: savedUser._id,
        licenseNumber,
        city,
        state,
        country: country || 'India',
        pincode,
        specialization,
        verified: false
      });
      await advocateProfile.save();
    }

    // Don't create token for advocates - they need admin approval
    if (role === 'advocate') {
      return res.status(201).json({
        success: true,
        msg: 'Registration successful. Please wait for admin approval before logging in.',
        user: {
          id: savedUser._id,
          name: savedUser.name,
          role: savedUser.role
        }
      });
    }

    // Create token for regular users
    const token = jwt.sign(
      { userId: savedUser._id, role: savedUser.role },
      process.env.JWT_SECRET || 'superlegaldoc_secret',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      success: true,
      token,
      user: {
        id: savedUser._id,
        name: savedUser.name,
        role: savedUser.role,
        languagePref: savedUser.languagePref
      }
    });
  } catch (err) {
    console.error(err);
    if (err.code === 11000) {
      return res.status(400).json({ msg: 'Email already exists' });
    }
    res.status(500).json({ msg: 'Server error' });
  }
};

// Login user
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ msg: 'Please enter all fields' });
    }

    // Check if user exists
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ success: false, msg: 'Invalid credentials' });
    }

    // Check if user is banned
    if (user.banned) {
      return res.status(403).json({ success: false, msg: 'Your account has been banned. Please contact support.' });
    }

    // Check if advocate is verified
    if (user.role === 'advocate' && !user.verified) {
      return res.status(403).json({ success: false, msg: 'Your account is pending admin approval. Please wait for verification.' });
    }

    // Validate password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, msg: 'Invalid credentials' });
    }

    // Create token with longer expiration
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'superlegaldoc_secret',
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        languagePref: user.languagePref
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Forgot password
const forgotPassword = async (req, res) => {
  try {
    const { email, phone } = req.body;

    // Validation
    if (!email || !phone) {
      return res.status(400).json({ msg: 'Please enter email and phone' });
    }

    // Check if user exists with matching email and phone
    const user = await User.findOne({ email, phone });
    if (!user) {
      return res.status(400).json({ msg: 'No user found with this email and phone combination' });
    }

    res.json({
      success: true,
      msg: 'User verified. Please proceed to reset password.',
      userId: user._id
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Reset password
const resetPassword = async (req, res) => {
  try {
    const { userId, name, newPassword, confirmPassword } = req.body;

    // Validation
    if (!userId || !name || !newPassword || !confirmPassword) {
      return res.status(400).json({ msg: 'Please enter all fields' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ msg: 'Passwords do not match' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ msg: 'Password must be at least 6 characters' });
    }

    // Check if user exists with matching ID and name
    const user = await User.findById(userId);
    if (!user) {
      return res.status(400).json({ msg: 'User not found' });
    }

    if (user.name !== name) {
      return res.status(400).json({ msg: 'Name does not match' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    // Update password
    user.passwordHash = passwordHash;
    await user.save();

    res.json({
      success: true,
      msg: 'Password updated successfully'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword
};