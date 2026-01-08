const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AdvocateProfile = require('../models/AdvocateProfile');
const Admin = require('../models/Admin');
const connectDB = require('../config/db');

// Connect to database
connectDB();

// Sample data
const sampleUsers = [
  {
    name: 'John Doe',
    email: 'john@example.com',
    phone: '+916123456789',
    password: 'password123',
    role: 'user',
    languagePref: 'english',
    city: 'Bangalore',
    state: 'Karnataka',
    country: 'India',
    pincode: '560001'
  },
  {
    name: 'Jane Smith',
    email: 'jane@example.com',
    phone: '+917654321098',
    password: 'password123',
    role: 'advocate',
    languagePref: 'english',
    licenseNumber: 'ADV123456',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    pincode: '400001',
    specialization: 'criminal'
  },
  {
    name: 'Admin User',
    email: 'admin@example.com',
    phone: '+918765432109',
    password: 'admin123',
    role: 'admin',
    languagePref: 'english',
    city: 'Delhi',
    state: 'Delhi',
    country: 'India',
    pincode: '110001'
  }
];

const createSampleData = async () => {
  try {
    // Clear existing data
    await User.deleteMany({});
    await AdvocateProfile.deleteMany({});
    
    console.log('Existing data cleared');
    
    // Create admin account
    const existingAdmin = await Admin.findOne({ username: 'admin' });
    if (!existingAdmin) {
      const salt = await bcrypt.genSalt(12);
      const passwordHash = await bcrypt.hash('admin', salt);
      const admin = new Admin({
        username: 'admin',
        passwordHash
      });
      await admin.save();
      console.log('Admin account created (username: admin, password: admin)');
    } else {
      console.log('Admin account already exists');
    }
    
    // Create users
    for (const userData of sampleUsers) {
      // Hash password
      const salt = await bcrypt.genSalt(12);
      const passwordHash = await bcrypt.hash(userData.password, salt);
      
      // Create user
      const user = new User({
        ...userData,
        passwordHash,
        verified: userData.role === 'advocate' ? false : undefined
      });
      
      const savedUser = await user.save();
      console.log(`Created user: ${savedUser.name} (${savedUser.email})`);
      
      // Create advocate profile if needed
      if (userData.role === 'advocate') {
        const advocateProfile = new AdvocateProfile({
          userId: savedUser._id,
          licenseNumber: userData.licenseNumber,
          verified: false,
          city: userData.city,
          state: userData.state,
          country: userData.country || 'India',
          pincode: userData.pincode,
          specialization: userData.specialization || 'other'
        });
        
        await advocateProfile.save();
        console.log(`Created advocate profile for: ${savedUser.name}`);
      }
    }
    
    console.log('Sample data created successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error creating sample data:', error);
    process.exit(1);
  }
};

// Run the function
createSampleData();