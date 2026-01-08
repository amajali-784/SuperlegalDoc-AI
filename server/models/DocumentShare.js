const mongoose = require('mongoose');

const documentShareSchema = new mongoose.Schema({
    documentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Document',
        required: true
    },
    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    sharedWithId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    permissions: {
        raw: {
            type: Boolean,
            default: false
        },
        summary: {
            type: Boolean,
            default: true
        },
        pictogram: {
            type: Boolean,
            default: true
        },
        forensic: {
            type: Boolean,
            default: false
        }
    },
    sharedAt: {
        type: Date,
        default: Date.now
    },
    expiresAt: {
        type: Date
    }
});

module.exports = mongoose.model('DocumentShare', documentShareSchema);