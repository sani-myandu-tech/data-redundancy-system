/**
 * backend/models/User.js
 * Mongoose schema for storing unique user records
 * Includes SHA-256 hash validation field and timestamps
 */

const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,6})+$/,
        'Please enter a valid email address',
      ],
      index: true, // Indexed for fast duplicate lookup
    },
    phone: {
      type: String,
      trim: true,
      default: null,
    },
    department: {
      type: String,
      trim: true,
      default: 'General',
    },
    dataHash: {
      type: String,
      required: true,
      unique: true,
      index: true, // Indexed for SHA-256 hash comparison
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
    versionKey: false,
  }
);

// Index for faster duplicate detection queries
UserSchema.index({ email: 1, dataHash: 1 });

// Virtual for formatted creation date
UserSchema.virtual('createdFormatted').get(function () {
  return this.createdAt.toLocaleDateString('en-ZA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
});

module.exports = mongoose.model('User', UserSchema);
