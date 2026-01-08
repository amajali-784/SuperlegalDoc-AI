const Case = require('../models/Case');
const Document = require('../models/Document');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

// Create a new case
const createCase = async (req, res) => {
  try {
    const { documentId, advocateId, permissions } = req.body;

    // Validate input
    if (!documentId || !advocateId) {
      return res.status(400).json({ msg: 'Document ID and Advocate ID are required' });
    }

    // Check if document exists and belongs to user
    const document = await Document.findById(documentId);
    if (!document) {
      return res.status(404).json({ msg: 'Document not found' });
    }

    if (document.ownerId.toString() !== req.user.userId) {
      return res.status(403).json({ msg: 'Access denied' });
    }

    // Check if advocate exists
    const advocate = await User.findById(advocateId);
    if (!advocate || advocate.role !== 'advocate') {
      return res.status(400).json({ msg: 'Invalid advocate' });
    }

    // Create case
    const newCase = new Case({
      documentId,
      userId: req.user.userId,
      advocateId,
      permissions: permissions || {
        raw: false,
        summary: true,
        pictogram: true,
        forensic: false
      }
    });

    const savedCase = await newCase.save();

    // Create audit log
    const auditLog = new AuditLog({
      actorId: req.user.userId,
      action: 'CASE_CREATE',
      targetId: savedCase._id,
      targetType: 'Case',
      ip: req.ip,
      details: { documentId, advocateId }
    });

    await auditLog.save();

    res.status(201).json({
      success: true,
      case: savedCase
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Get user cases
const getUserCases = async (req, res) => {
  try {
    const cases = await Case.find({ userId: req.user.userId })
      .populate('documentId', 'filename docType')
      .populate('advocateId', 'name')
      .sort({ createdAt: -1 });

    // Filter out cases where document or advocate no longer exist or don't have required properties
    const validCases = cases.filter(caseItem =>
      caseItem &&
      caseItem.documentId &&
      caseItem.advocateId &&
      caseItem.documentId._id &&
      caseItem.advocateId._id
    );

    res.json({
      success: true,
      cases: validCases
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Get advocate cases
const getAdvocateCases = async (req, res) => {
  try {
    // Check if user is advocate
    if (req.user.role !== 'advocate') {
      return res.status(403).json({ msg: 'Access denied' });
    }

    const cases = await Case.find({ advocateId: req.user.userId })
      .populate('documentId', 'filename docType')
      .populate('userId', 'name')
      .sort({ createdAt: -1 });

    // Filter out cases where document or user no longer exist or don't have required properties
    const validCases = cases.filter(caseItem =>
      caseItem &&
      caseItem.documentId &&
      caseItem.userId &&
      caseItem.documentId._id &&
      caseItem.userId._id
    );

    res.json({
      success: true,
      cases: validCases
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Update case status
const updateCaseStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Validate status
    const validStatuses = ['requested', 'accepted', 'rejected', 'in_progress', 'resolved'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ msg: 'Invalid status' });
    }

    const caseItem = await Case.findById(id);
    if (!caseItem) {
      return res.status(404).json({ msg: 'Case not found' });
    }

    // Check permissions
    if (req.user.role === 'advocate' && caseItem.advocateId.toString() !== req.user.userId) {
      return res.status(403).json({ msg: 'Access denied' });
    } else if (req.user.role === 'user' && caseItem.userId.toString() !== req.user.userId) {
      return res.status(403).json({ msg: 'Access denied' });
    }

    caseItem.status = status;
    await caseItem.save();

    // Populate the updated case with related data
    const populatedCase = await Case.findById(caseItem._id)
      .populate('documentId', 'filename docType')
      .populate('userId', 'name')
      .populate('advocateId', 'name');

    // Additional check to ensure populated fields are valid
    if (!populatedCase.documentId || !populatedCase.userId || !populatedCase.advocateId) {
      return res.status(404).json({ msg: 'Related data not found' });
    }

    // Create audit log
    const auditLog = new AuditLog({
      actorId: req.user.userId,
      action: 'CASE_STATUS_UPDATE',
      targetId: caseItem._id,
      targetType: 'Case',
      ip: req.ip,
      details: { status }
    });

    await auditLog.save();

    res.json({
      success: true,
      case: populatedCase
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// Add message to case
const addCaseMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { text, attachments } = req.body;

    if (!text) {
      return res.status(400).json({ msg: 'Message text is required' });
    }

    const caseItem = await Case.findById(id);
    if (!caseItem) {
      return res.status(404).json({ msg: 'Case not found' });
    }

    // Check permissions
    if (req.user.role === 'advocate' && caseItem.advocateId.toString() !== req.user.userId) {
      return res.status(403).json({ msg: 'Access denied' });
    } else if (req.user.role === 'user' && caseItem.userId.toString() !== req.user.userId) {
      return res.status(403).json({ msg: 'Access denied' });
    }

    // Add message
    caseItem.messages.push({
      senderId: req.user.userId,
      senderRole: req.user.role,
      text,
      attachments: attachments || []
    });

    await caseItem.save();

    // Populate the updated case with related data
    const populatedCase = await Case.findById(caseItem._id)
      .populate('documentId', 'filename docType')
      .populate('userId', 'name')
      .populate('advocateId', 'name');

    // Additional check to ensure populated fields are valid
    if (!populatedCase.documentId || !populatedCase.userId || !populatedCase.advocateId) {
      return res.status(404).json({ msg: 'Related data not found' });
    }

    // Create audit log
    const auditLog = new AuditLog({
      actorId: req.user.userId,
      action: 'CASE_MESSAGE_ADD',
      targetId: caseItem._id,
      targetType: 'Case',
      ip: req.ip,
      details: { messageLength: text.length }
    });

    await auditLog.save();

    res.json({
      success: true,
      case: populatedCase
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

module.exports = {
  createCase,
  getUserCases,
  getAdvocateCases,
  updateCaseStatus,
  addCaseMessage
};