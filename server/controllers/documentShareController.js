const DocumentShare = require('../models/DocumentShare');
const Document = require('../models/Document');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

// Share a document with an advocate
const shareDocument = async (req, res) => {
    try {
        const { documentId, sharedWithId, permissions } = req.body;

        // Validate input
        if (!documentId || !sharedWithId) {
            return res.status(400).json({ msg: 'Document ID and share recipient ID are required' });
        }

        // Check if document exists and belongs to user
        const document = await Document.findById(documentId);
        if (!document) {
            return res.status(404).json({ msg: 'Document not found' });
        }

        if (document.ownerId.toString() !== req.user.userId) {
            return res.status(403).json({ msg: 'Access denied' });
        }

        // Check if recipient exists and is an advocate
        const recipient = await User.findById(sharedWithId);
        if (!recipient || recipient.role !== 'advocate') {
            return res.status(400).json({ msg: 'Invalid recipient' });
        }

        // Check if already shared
        const existingShare = await DocumentShare.findOne({ documentId, sharedWithId });
        if (existingShare) {
            return res.status(400).json({ msg: 'Document already shared with this advocate' });
        }

        // Create share record
        const newShare = new DocumentShare({
            documentId,
            ownerId: req.user.userId,
            sharedWithId,
            permissions: permissions || {
                raw: false,
                summary: true,
                pictogram: true,
                forensic: false
            }
        });

        const savedShare = await newShare.save();

        // Create audit log
        const auditLog = new AuditLog({
            actorId: req.user.userId,
            action: 'DOCUMENT_SHARE',
            targetId: documentId,
            targetType: 'Document',
            ip: req.ip,
            details: { sharedWithId, permissions }
        });

        await auditLog.save();

        res.status(201).json({
            success: true,
            share: savedShare
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server error' });
    }
};

// Get documents shared with a user
const getSharedDocuments = async (req, res) => {
    try {
        const shares = await DocumentShare.find({ sharedWithId: req.user.userId })
            .populate('documentId', 'filename docType summary pictogram forensicReport')
            .populate('ownerId', 'name email')
            .sort({ sharedAt: -1 });

        res.json({
            success: true,
            shares
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server error' });
    }
};

// Update share permissions
const updateSharePermissions = async (req, res) => {
    try {
        const { shareId } = req.params;
        const { permissions } = req.body;

        const share = await DocumentShare.findById(shareId);
        if (!share) {
            return res.status(404).json({ msg: 'Share record not found' });
        }

        // Check if user owns the document
        if (share.ownerId.toString() !== req.user.userId) {
            return res.status(403).json({ msg: 'Access denied' });
        }

        share.permissions = permissions;
        const updatedShare = await share.save();

        // Create audit log
        const auditLog = new AuditLog({
            actorId: req.user.userId,
            action: 'SHARE_PERMISSIONS_UPDATE',
            targetId: shareId,
            targetType: 'DocumentShare',
            ip: req.ip,
            details: { permissions }
        });

        await auditLog.save();

        res.json({
            success: true,
            share: updatedShare
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server error' });
    }
};

// Revoke document share
const revokeShare = async (req, res) => {
    try {
        const { shareId } = req.params;

        const share = await DocumentShare.findById(shareId);
        if (!share) {
            return res.status(404).json({ msg: 'Share record not found' });
        }

        // Check if user owns the document
        if (share.ownerId.toString() !== req.user.userId) {
            return res.status(403).json({ msg: 'Access denied' });
        }

        await DocumentShare.findByIdAndDelete(shareId);

        // Create audit log
        const auditLog = new AuditLog({
            actorId: req.user.userId,
            action: 'DOCUMENT_SHARE_REVOKE',
            targetId: shareId,
            targetType: 'DocumentShare',
            ip: req.ip
        });

        await auditLog.save();

        res.json({
            success: true,
            msg: 'Document share revoked successfully'
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server error' });
    }
};

module.exports = {
    shareDocument,
    getSharedDocuments,
    updateSharePermissions,
    revokeShare
};