const Document = require('../models/Document');
const User = require('../models/User');

// Get all documents for a specific user (for admin panel)
const getUserDocuments = async (req, res) => {
    try {
        const { userId } = req.params;

        // Check if user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }

        // Get all documents for this user
        const documents = await Document.find({ ownerId: userId })
            .select('filename docType uploadedAt forensicReport.summary forensicReport.score')
            .sort({ uploadedAt: -1 });

        res.json({
            success: true,
            documents
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server error' });
    }
};

// Delete a user's document (for admin panel)
const deleteUserDocument = async (req, res) => {
    try {
        const { documentId } = req.params;

        // Find document
        const document = await Document.findById(documentId);
        if (!document) {
            return res.status(404).json({ msg: 'Document not found' });
        }

        // Delete document
        await Document.findByIdAndDelete(documentId);

        res.json({
            success: true,
            msg: 'Document deleted successfully'
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server error' });
    }
};

module.exports = {
    getUserDocuments,
    deleteUserDocument
};