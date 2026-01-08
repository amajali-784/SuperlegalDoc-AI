const User = require('../models/User');
const AdvocateProfile = require('../models/AdvocateProfile');
const Case = require('../models/Case');
const AuditLog = require('../models/AuditLog');

// Get advocate profile
const getAdvocateProfile = async (req, res) => {
  try {
    // Check if user is advocate
    if (req.user.role !== 'advocate') {
      return res.status(403).json({ msg: 'Access denied' });
    }

    const profile = await AdvocateProfile.findOne({ userId: req.user.userId });

    res.json({
      success: true,
      profile
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Update advocate profile
const updateAdvocateProfile = async (req, res) => {
  try {
    const { city, country, licenseNumber, profilePic } = req.body;

    // Check if user is advocate
    if (req.user.role !== 'advocate') {
      return res.status(403).json({ msg: 'Access denied' });
    }

    // Find or create advocate profile
    let profile = await AdvocateProfile.findOne({ userId: req.user.userId });

    if (!profile) {
      profile = new AdvocateProfile({
        userId: req.user.userId,
        licenseNumber: licenseNumber || '',
        city: city || '',
        country: country || '',
        profilePic: profilePic || ''
      });
    } else {
      // Update fields
      if (city) profile.city = city;
      if (country) profile.country = country;
      if (licenseNumber) profile.licenseNumber = licenseNumber;
      if (profilePic) profile.profilePic = profilePic;
    }

    const savedProfile = await profile.save();

    // Create audit log
    const auditLog = new AuditLog({
      actorId: req.user.userId,
      action: 'ADVOCATE_PROFILE_UPDATE',
      targetId: profile._id,
      targetType: 'AdvocateProfile',
      ip: req.ip
    });

    await auditLog.save();

    res.json({
      success: true,
      profile: savedProfile
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Get advocates (for user to connect with)
const getAdvocates = async (req, res) => {
  try {
    // Get verified advocates
    const users = await User.find({
      role: 'advocate',
      verified: true
    }).select('-passwordHash');

    console.log(`Found ${users.length} verified advocates`);

    // Populate advocate profiles with specialization and other details
    const advocates = await Promise.all(users.map(async (user) => {
      const profile = await AdvocateProfile.findOne({ userId: user._id });
      console.log(`Profile for user ${user._id}:`, profile);

      return {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        verified: user.verified,
        city: profile ? profile.city : user.city || '',
        state: profile ? profile.state : user.state || '',
        country: profile ? profile.country : user.country || '',
        pincode: profile ? profile.pincode : user.pincode || '',
        specialization: profile ? profile.specialization : '',
        profilePic: profile ? profile.profilePic : '',
        licenseNumber: profile ? profile.licenseNumber : user.licenseNumber || ''
      };
    }));

    console.log('Sending advocates response:', advocates);

    res.json({
      success: true,
      advocates
    });
  } catch (err) {
    console.error('Error in getAdvocates:', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

module.exports = {
  getAdvocateProfile,
  updateAdvocateProfile,
  getAdvocates
};