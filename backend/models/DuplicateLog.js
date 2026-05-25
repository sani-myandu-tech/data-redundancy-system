/**
 * backend/models/DuplicateLog.js
 * Schema for logging all duplicate submission attempts
 * Used for admin analytics and audit trail
 */

const mongoose = require('mongoose');

const DuplicateLogSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      trim: true,
      default: 'Unknown',
    },
    reason: {
      type: String,
      required: true,
      enum: [
        'DUPLICATE_EMAIL',
        'DUPLICATE_HASH',
        'DUPLICATE_EMAIL_AND_HASH',
        'INVALID_INPUT',
      ],
    },
    reasonDetail: {
      type: String,
      default: 'Duplicate entry detected and rejected',
    },
    ipAddress: {
      type: String,
      default: 'Unknown',
    },
    attemptedData: {
      type: mongoose.Schema.Types.Mixed, // Stores sanitized attempted payload
      default: {},
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Index for time-based analytics queries
DuplicateLogSchema.index({ createdAt: -1 });
DuplicateLogSchema.index({ email: 1, createdAt: -1 });

module.exports = mongoose.model('DuplicateLog', DuplicateLogSchema);
