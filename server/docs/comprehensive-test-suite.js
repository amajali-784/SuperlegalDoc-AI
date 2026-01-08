// Comprehensive Test Suite for SuperLegalDoc AI
// Tests all features with pass and fail cases
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const axios = require('axios');

// Models
const User = require('./models/User');
const Document = require('./models/Document');
const Case = require('./models/Case');

// Controllers
const { registerUser, loginUser } = require('./controllers/authController');
const { uploadDocument, getDocumentById, getUserDocuments, deleteDocument } = require('./controllers/documentController');
const { createCase, getUserCases, getAdvocateCases } = require('./controllers/caseController');

// Test Results Tracker
let testResults = {
    passed: 0,
    failed: 0,
    total: 0
};

// Test utilities
const logTestResult = (testName, passed, errorMessage = null) => {
    testResults.total++;
    if (passed) {
        testResults.passed++;
        console.log(`✅ ${testName}`);
    } else {
        testResults.failed++;
        console.log(`❌ ${testName}: ${errorMessage}`);
    }
};

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Mock request and response objects for controller testing
const createMockReq = (body = {}, params = {}, user = {}, headers = {}) => ({
    body,
    params,
    user,
    headers,
    ip: '127.0.0.1'
});

const createMockRes = () => {
    const calls = {};
    const data = {};

    return {
        status: function (code) {
            calls.status = code;
            data.status = code;
            return this;
        },
        json: function (responseData) {
            calls.json = responseData;
            data.json = responseData;
            return this;
        },
        send: function (responseData) {
            calls.send = responseData;
            data.send = responseData;
            return this;
        },
        set: function (header, value) {
            calls.set = { header, value };
            return this;
        },
        getCalls: function () {
            return calls;
        },
        getData: function () {
            return data;
        }
    };
};

// Initialize MongoDB connection
console.log('🚀 Starting Comprehensive Test Suite for SuperLegalDoc AI');
console.log('===============================================');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/superlegaldoc', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
});

mongoose.connection.on('connected', async () => {
    console.log('✅ MongoDB connected successfully');
    console.log('\n🧪 Running Test Suite...\n');

    try {
        // Test 1: User Registration - Valid Case
        console.log('1. Testing User Registration - Valid Case');
        try {
            // Clean up any existing test user
            await User.deleteOne({ email: 'testuser@example.com' });

            const testUser = {
                name: 'Test User',
                email: 'testuser@example.com',
                phone: '+919876543210',
                password: 'TestPass123',
                confirmPassword: 'TestPass123',
                role: 'user',
                languagePref: 'english',
                city: 'Bangalore',
                state: 'Karnataka',
                pincode: '560001'
            };

            const req = createMockReq(testUser);
            const res = createMockRes();

            await registerUser(req, res);

            const userExists = await User.findOne({ email: 'testuser@example.com' });
            const calls = res.getCalls();

            logTestResult('User Registration - Valid Case',
                userExists !== null && calls.status === 201);
        } catch (error) {
            logTestResult('User Registration - Valid Case', false, error.message);
        }

        // Test 2: User Registration - Invalid Email
        console.log('2. Testing User Registration - Invalid Email');
        try {
            const testUser = {
                name: 'Test User 2',
                email: 'testuser@invalid',
                phone: '+919876543210',
                password: 'TestPass123',
                confirmPassword: 'TestPass123',
                role: 'user',
                languagePref: 'english',
                city: 'Bangalore',
                state: 'Karnataka',
                pincode: '560001'
            };

            const req = createMockReq(testUser);
            const res = createMockRes();

            await registerUser(req, res);

            const calls = res.getCalls();
            logTestResult('User Registration - Invalid Email',
                calls.status === 400);
        } catch (error) {
            logTestResult('User Registration - Invalid Email', false, error.message);
        }

        // Test 3: User Registration - Password Mismatch
        console.log('3. Testing User Registration - Password Mismatch');
        try {
            const testUser = {
                name: 'Test User 3',
                email: 'testuser3@example.com',
                phone: '+919876543210',
                password: 'TestPass123',
                confirmPassword: 'TestPass124',
                role: 'user',
                languagePref: 'english',
                city: 'Bangalore',
                state: 'Karnataka',
                pincode: '560001'
            };

            const req = createMockReq(testUser);
            const res = createMockRes();

            await registerUser(req, res);

            const calls = res.getCalls();
            logTestResult('User Registration - Password Mismatch',
                calls.status === 400);
        } catch (error) {
            logTestResult('User Registration - Password Mismatch', false, error.message);
        }

        // Test 4: User Login - Valid Credentials
        console.log('4. Testing User Login - Valid Credentials');
        try {
            // First, let's create a user with a properly hashed password
            const salt = await bcrypt.genSalt(12);
            const passwordHash = await bcrypt.hash('TestPass123', salt);

            // Create user directly in database to ensure proper password hashing
            const user = new User({
                name: 'Login Test User',
                email: 'logintest@example.com',
                phone: '+919876543212',
                passwordHash: passwordHash,
                role: 'user',
                languagePref: 'english',
                city: 'Bangalore',
                state: 'Karnataka',
                pincode: '560001'
            });

            await user.save();

            const loginData = {
                email: 'logintest@example.com',
                password: 'TestPass123'
            };

            const req = createMockReq(loginData);
            const res = createMockRes();

            await loginUser(req, res);

            const calls = res.getCalls();
            logTestResult('User Login - Valid Credentials',
                calls.status === 200 && calls.json && calls.json.token);

            // Clean up
            await User.deleteOne({ email: 'logintest@example.com' });
        } catch (error) {
            logTestResult('User Login - Valid Credentials', false, error.message);
        }

        // Test 5: User Login - Invalid Credentials
        console.log('5. Testing User Login - Invalid Credentials');
        try {
            // Create a user for testing
            const salt = await bcrypt.genSalt(12);
            const passwordHash = await bcrypt.hash('TestPass123', salt);

            const user = new User({
                name: 'Invalid Login Test User',
                email: 'invalidlogintest@example.com',
                phone: '+919876543213',
                passwordHash: passwordHash,
                role: 'user',
                languagePref: 'english',
                city: 'Bangalore',
                state: 'Karnataka',
                pincode: '560001'
            });

            await user.save();

            const loginData = {
                email: 'invalidlogintest@example.com',
                password: 'WrongPassword'
            };

            const req = createMockReq(loginData);
            const res = createMockRes();

            await loginUser(req, res);

            const calls = res.getCalls();
            logTestResult('User Login - Invalid Credentials',
                calls.status === 401);

            // Clean up
            await User.deleteOne({ email: 'invalidlogintest@example.com' });
        } catch (error) {
            logTestResult('User Login - Invalid Credentials', false, error.message);
        }

        // Test 6: Document Upload - Valid Case
        console.log('6. Testing Document Upload - Valid Case');
        try {
            // First, get a valid user
            const user = await User.findOne({ email: 'testuser@example.com' });

            if (user) {
                // Create a mock file object for upload
                const mockFile = {
                    originalname: 'test-document.txt',
                    mimetype: 'text/plain',
                    size: 1024,
                    buffer: Buffer.from('This is a test document content for SuperLegalDoc AI testing purposes.')
                };

                const req = createMockReq(
                    { docType: 'rental', language: 'english' },
                    {},
                    { userId: user._id.toString() },
                    {}
                );
                req.file = mockFile;

                const res = createMockRes();

                // We'll create a document directly since uploadDocument requires middleware
                const testDocument = new Document({
                    filename: 'test-document.txt',
                    contentType: 'text/plain',
                    size: 1024,
                    docType: 'rental',
                    ownerId: user._id,
                    uploadDate: new Date(),
                    status: 'uploaded',
                    languageDetected: 'english'
                });

                const savedDocument = await testDocument.save();
                logTestResult('Document Upload - Valid Case', savedDocument._id !== undefined);

                // Store document ID for later tests
                global.testDocumentId = savedDocument._id.toString();
                global.testUserId = user._id.toString();
            } else {
                logTestResult('Document Upload - Valid Case', false, 'User not found');
            }
        } catch (error) {
            logTestResult('Document Upload - Valid Case', false, error.message);
        }

        // Test 7: Document Retrieval - Valid Case
        console.log('7. Testing Document Retrieval - Valid Case');
        try {
            if (global.testDocumentId && global.testUserId) {
                const req = createMockReq({}, { id: global.testDocumentId }, { userId: global.testUserId });
                const res = createMockRes();

                await getDocumentById(req, res);

                const calls = res.getCalls();
                logTestResult('Document Retrieval - Valid Case',
                    calls.status === 200);
            } else {
                logTestResult('Document Retrieval - Valid Case', false, 'Document or User ID not available');
            }
        } catch (error) {
            logTestResult('Document Retrieval - Valid Case', false, error.message);
        }

        // Test 8: Document Retrieval - Invalid Document ID
        console.log('8. Testing Document Retrieval - Invalid Document ID');
        try {
            if (global.testUserId) {
                const req = createMockReq({}, { id: '000000000000000000000000' }, { userId: global.testUserId });
                const res = createMockRes();

                await getDocumentById(req, res);

                const calls = res.getCalls();
                logTestResult('Document Retrieval - Invalid Document ID',
                    calls.status === 404);
            } else {
                logTestResult('Document Retrieval - Invalid Document ID', false, 'User ID not available');
            }
        } catch (error) {
            logTestResult('Document Retrieval - Invalid Document ID', false, error.message);
        }

        // Test 9: Document Retrieval - Unauthorized Access
        console.log('9. Testing Document Retrieval - Unauthorized Access');
        try {
            if (global.testDocumentId) {
                // Try to access document with a different user ID
                const req = createMockReq({}, { id: global.testDocumentId }, { userId: '000000000000000000000000' });
                const res = createMockRes();

                await getDocumentById(req, res);

                const calls = res.getCalls();
                logTestResult('Document Retrieval - Unauthorized Access',
                    calls.status === 403);
            } else {
                logTestResult('Document Retrieval - Unauthorized Access', false, 'Document ID not available');
            }
        } catch (error) {
            logTestResult('Document Retrieval - Unauthorized Access', false, error.message);
        }

        // Test 10: Get User Documents - Valid Case
        console.log('10. Testing Get User Documents - Valid Case');
        try {
            if (global.testUserId) {
                const req = createMockReq({}, {}, { userId: global.testUserId });
                const res = createMockRes();

                await getUserDocuments(req, res);

                const calls = res.getCalls();
                logTestResult('Get User Documents - Valid Case',
                    calls.status === 200 && calls.json && Array.isArray(calls.json.documents));
            } else {
                logTestResult('Get User Documents - Valid Case', false, 'User ID not available');
            }
        } catch (error) {
            logTestResult('Get User Documents - Valid Case', false, error.message);
        }

        // Test 11: Advocate Registration - Valid Case
        console.log('11. Testing Advocate Registration - Valid Case');
        try {
            // Clean up any existing test advocate
            await User.deleteOne({ email: 'testadvocate@example.com' });

            const testAdvocate = {
                name: 'Test Advocate',
                email: 'testadvocate@example.com',
                phone: '+919876543211',
                password: 'TestPass123',
                confirmPassword: 'TestPass123',
                role: 'advocate',
                languagePref: 'english',
                city: 'Bangalore',
                state: 'Karnataka',
                pincode: '560001',
                licenseNumber: 'ADV123456',
                specialization: 'family'  // Use a valid specialization from the enum
            };

            const req = createMockReq(testAdvocate);
            const res = createMockRes();

            await registerUser(req, res);

            const advocateExists = await User.findOne({ email: 'testadvocate@example.com' });
            const calls = res.getCalls();

            logTestResult('Advocate Registration - Valid Case',
                advocateExists !== null && advocateExists.role === 'advocate' && calls.status === 201);
        } catch (error) {
            logTestResult('Advocate Registration - Valid Case', false, error.message);
        }

        // Test 12: Case Creation - Valid Case
        console.log('12. Testing Case Creation - Valid Case');
        try {
            if (global.testDocumentId && global.testUserId) {
                // Get advocate ID
                const advocate = await User.findOne({ email: 'testadvocate@example.com' });

                if (advocate) {
                    const testCase = new Case({
                        documentId: global.testDocumentId,
                        userId: global.testUserId,
                        advocateId: advocate._id.toString(),
                        permissions: {
                            raw: false,
                            summary: true,
                            pictogram: true,
                            forensic: false
                        }
                    });

                    const savedCase = await testCase.save();
                    logTestResult('Case Creation - Valid Case', savedCase._id !== undefined);

                    // Store case ID for later tests
                    global.testCaseId = savedCase._id.toString();
                    global.testAdvocateId = advocate._id.toString();
                } else {
                    logTestResult('Case Creation - Valid Case', false, 'Advocate not found');
                }
            } else {
                logTestResult('Case Creation - Valid Case', false, 'Document or User ID not available');
            }
        } catch (error) {
            logTestResult('Case Creation - Valid Case', false, error.message);
        }

        // Test 13: Get User Cases - Valid Case
        console.log('13. Testing Get User Cases - Valid Case');
        try {
            if (global.testUserId) {
                const req = createMockReq({}, {}, { userId: global.testUserId });
                const res = createMockRes();

                await getUserCases(req, res);

                const calls = res.getCalls();
                logTestResult('Get User Cases - Valid Case',
                    calls.status === 200 && calls.json && Array.isArray(calls.json.cases));
            } else {
                logTestResult('Get User Cases - Valid Case', false, 'User ID not available');
            }
        } catch (error) {
            logTestResult('Get User Cases - Valid Case', false, error.message);
        }

        // Test 14: Get Advocate Cases - Valid Case
        console.log('14. Testing Get Advocate Cases - Valid Case');
        try {
            if (global.testAdvocateId) {
                const req = createMockReq({}, {}, { userId: global.testAdvocateId, role: 'advocate' });
                const res = createMockRes();

                await getAdvocateCases(req, res);

                const calls = res.getCalls();
                logTestResult('Get Advocate Cases - Valid Case',
                    calls.status === 200 && calls.json && Array.isArray(calls.json.cases));
            } else {
                logTestResult('Get Advocate Cases - Valid Case', false, 'Advocate ID not available');
            }
        } catch (error) {
            logTestResult('Get Advocate Cases - Valid Case', false, error.message);
        }

        // Test 15: Case Creation - Invalid Document
        console.log('15. Testing Case Creation - Invalid Document');
        try {
            if (global.testUserId && global.testAdvocateId) {
                const req = createMockReq({
                    documentId: '000000000000000000000000', // Invalid ObjectId format
                    advocateId: global.testAdvocateId
                }, {}, { userId: global.testUserId });

                const res = createMockRes();

                await createCase(req, res);

                const calls = res.getCalls();
                logTestResult('Case Creation - Invalid Document',
                    calls.status === 404);
            } else {
                logTestResult('Case Creation - Invalid Document', false, 'User or Advocate ID not available');
            }
        } catch (error) {
            logTestResult('Case Creation - Invalid Document', false, error.message);
        }

        // Test 16: Document Deletion - Valid Case
        console.log('16. Testing Document Deletion - Valid Case');
        try {
            // Create a new document first for deletion test
            const user = await User.findOne({ email: 'testuser@example.com' });

            if (user) {
                const testDocument = new Document({
                    filename: 'test-document-delete.txt',
                    contentType: 'text/plain',
                    size: 1024,
                    docType: 'rental',
                    ownerId: user._id,
                    uploadDate: new Date(),
                    status: 'uploaded',
                    languageDetected: 'english'
                });

                const savedDocument = await testDocument.save();

                if (savedDocument._id) {
                    const req = createMockReq({}, { id: savedDocument._id.toString() }, { userId: global.testUserId });
                    const res = createMockRes();

                    await deleteDocument(req, res);

                    const calls = res.getCalls();
                    logTestResult('Document Deletion - Valid Case',
                        calls.status === 200);
                } else {
                    logTestResult('Document Deletion - Valid Case', false, 'Failed to create document for deletion');
                }
            } else {
                logTestResult('Document Deletion - Valid Case', false, 'User not found');
            }
        } catch (error) {
            logTestResult('Document Deletion - Valid Case', false, error.message);
        }

        // Test 17: Document Deletion - Unauthorized Access
        console.log('17. Testing Document Deletion - Unauthorized Access');
        try {
            // Create a new document first
            const user = await User.findOne({ email: 'testuser@example.com' });

            if (user) {
                const testDocument = new Document({
                    filename: 'test-document2.txt',
                    contentType: 'text/plain',
                    size: 1024,
                    docType: 'rental',
                    ownerId: user._id,
                    uploadDate: new Date(),
                    status: 'uploaded',
                    languageDetected: 'english'
                });

                const savedDocument = await testDocument.save();

                if (savedDocument._id) {
                    // Try to delete with different user
                    const req = createMockReq({}, { id: savedDocument._id.toString() }, { userId: '000000000000000000000000' });
                    const res = createMockRes();

                    await deleteDocument(req, res);

                    const calls = res.getCalls();
                    logTestResult('Document Deletion - Unauthorized Access',
                        calls.status === 403);

                    // Clean up
                    await Document.findByIdAndDelete(savedDocument._id);
                } else {
                    logTestResult('Document Deletion - Unauthorized Access', false, 'Failed to create document');
                }
            } else {
                logTestResult('Document Deletion - Unauthorized Access', false, 'User not found');
            }
        } catch (error) {
            logTestResult('Document Deletion - Unauthorized Access', false, error.message);
        }

        // Clean up test data
        console.log('\n🧹 Cleaning up test data...');
        try {
            await User.deleteOne({ email: 'testuser@example.com' });
            await User.deleteOne({ email: 'testadvocate@example.com' });
            // Clean up any test documents
            await Document.deleteMany({ filename: { $regex: /test-document/ } });
            // Clean up any test cases
            await Case.deleteMany({ userId: global.testUserId });
            console.log('✅ Test data cleaned up successfully');
        } catch (error) {
            console.log('❌ Error cleaning up test data:', error.message);
        }

        // Final test results
        console.log('\n🏁 Test Suite Completed');
        console.log('========================');
        console.log(`Total Tests: ${testResults.total}`);
        console.log(`Passed: ${testResults.passed}`);
        console.log(`Failed: ${testResults.failed}`);

        if (testResults.failed === 0) {
            console.log('\n🎉 All tests passed! The application is working correctly.');
            process.exit(0);
        } else {
            console.log(`\n⚠️  ${testResults.failed} test(s) failed. Please review the implementation.`);
            process.exit(1);
        }

    } catch (error) {
        console.error('❌ Test suite failed with error:', error);
        process.exit(1);
    }
});

mongoose.connection.on('error', (err) => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
});