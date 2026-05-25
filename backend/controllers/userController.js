/**
 * backend/controllers/userController.js
 * Core business logic for the Data Redundancy Removal System
 * Handles: input sanitization, SHA-256 hashing, duplicate detection, logging
 */

const crypto = require('crypto');
const User = require('../models/User');
const DuplicateLog = require('../models/DuplicateLog');

// ─── Helper: Generate SHA-256 Hash ────────────────────────────────────────────
const generateHash = (data) => {
  const secret = process.env.HASH_SECRET || 'default_secret';
  const payload = `${data.email.toLowerCase().trim()}|${data.name.toLowerCase().trim()}`;
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
};

// ─── Helper: Sanitize Input ────────────────────────────────────────────────────
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return '';
  return input.replace(/<[^>]*>/g, '').trim(); // Strip HTML tags
};

// ─── @route   POST /api/users/submit ──────────────────────────────────────────
// ─── @desc    Submit new user data with duplicate detection
const submitUser = async (req, res) => {
  try {
    const { name, email, phone, department } = req.body;

    // --- Input Validation ---
    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: 'Name and email are required fields.',
        code: 'MISSING_FIELDS',
      });
    }

    // --- Sanitize Inputs ---
    const sanitizedName = sanitizeInput(name);
    const sanitizedEmail = sanitizeInput(email).toLowerCase();
    const sanitizedPhone = sanitizeInput(phone || '');
    const sanitizedDept = sanitizeInput(department || 'General');

    // --- Email Format Validation ---
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,6})+$/;
    if (!emailRegex.test(sanitizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email address format.',
        code: 'INVALID_EMAIL',
      });
    }

    // --- Generate SHA-256 Hash ---
    const dataHash = generateHash({ name: sanitizedName, email: sanitizedEmail });

    // --- Duplicate Detection: Check Email AND Hash ---
    const [existingEmail, existingHash] = await Promise.all([
      User.findOne({ email: sanitizedEmail }),
      User.findOne({ dataHash }),
    ]);

    if (existingEmail || existingHash) {
      // Determine duplicate reason
      let reason = 'DUPLICATE_EMAIL';
      if (existingEmail && existingHash) reason = 'DUPLICATE_EMAIL_AND_HASH';
      else if (existingHash) reason = 'DUPLICATE_HASH';

      // Log the duplicate attempt
      await DuplicateLog.create({
        email: sanitizedEmail,
        name: sanitizedName,
        reason,
        reasonDetail: `Duplicate detected: ${reason.replace(/_/g, ' ')}`,
        ipAddress: req.ip || req.connection.remoteAddress || 'Unknown',
        attemptedData: { name: sanitizedName, email: sanitizedEmail, department: sanitizedDept },
      });

      return res.status(409).json({
        success: false,
        message: '⚠️ Duplicate entry detected. This record already exists in the database.',
        code: reason,
        duplicate: true,
        existingRecord: existingEmail
          ? { email: existingEmail.email, createdAt: existingEmail.createdAt }
          : null,
      });
    }

    // --- Insert Unique User ---
    const newUser = await User.create({
      name: sanitizedName,
      email: sanitizedEmail,
      phone: sanitizedPhone || null,
      department: sanitizedDept,
      dataHash,
    });

    return res.status(201).json({
      success: true,
      message: '✅ User record submitted and stored successfully.',
      data: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        department: newUser.department,
        createdAt: newUser.createdAt,
      },
    });

  } catch (error) {
    console.error('❌ submitUser error:', error);

    // Handle Mongoose duplicate key error
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: '⚠️ Duplicate entry detected at database level.',
        code: 'DB_DUPLICATE_KEY',
        duplicate: true,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again.',
      code: 'SERVER_ERROR',
    });
  }
};

// ─── @route   GET /api/users ───────────────────────────────────────────────────
// ─── @desc    Get all users (paginated)
const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find({}, '-dataHash').sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      data: users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('❌ getAllUsers error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch users.' });
  }
};

// ─── @route   GET /api/users/check-duplicate ──────────────────────────────────
// ─── @desc    Real-time duplicate check (used by frontend on blur)
const checkDuplicate = async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email parameter required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });

    return res.status(200).json({
      success: true,
      isDuplicate: !!existing,
      message: existing ? '⚠️ This email already exists in the system.' : '✅ Email is available.',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Check failed.' });
  }
};

// ─── @route   GET /api/users/logs ─────────────────────────────────────────────
// ─── @desc    Get duplicate logs for admin dashboard
const getDuplicateLogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      DuplicateLog.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit),
      DuplicateLog.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      data: logs,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch logs.' });
  }
};

// ─── @route   GET /api/users/analytics ───────────────────────────────────────
// ─── @desc    Dashboard analytics summary
const getAnalytics = async (req, res) => {
  try {
    const [totalUsers, totalDuplicates, recentLogs, recentUsers] = await Promise.all([
      User.countDocuments(),
      DuplicateLog.countDocuments(),
      DuplicateLog.find({}).sort({ createdAt: -1 }).limit(5),
      User.find({}, 'name email department createdAt').sort({ createdAt: -1 }).limit(5),
    ]);

    // Duplicate reasons breakdown
    const reasonBreakdown = await DuplicateLog.aggregate([
      { $group: { _id: '$reason', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Last 7 days trend
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [recentUserCount, recentDupCount] = await Promise.all([
      User.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      DuplicateLog.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    ]);

    return res.status(200).json({
      success: true,
      analytics: {
        totalUsers,
        totalDuplicates,
        duplicateRate: totalUsers > 0
          ? ((totalDuplicates / (totalUsers + totalDuplicates)) * 100).toFixed(1)
          : 0,
        last7Days: { users: recentUserCount, duplicates: recentDupCount },
        reasonBreakdown,
        recentLogs,
        recentUsers,
      },
    });
  } catch (error) {
    console.error('❌ getAnalytics error:', error);
    return res.status(500).json({ success: false, message: 'Analytics fetch failed.' });
  }
};

module.exports = { submitUser, getAllUsers, checkDuplicate, getDuplicateLogs, getAnalytics };
