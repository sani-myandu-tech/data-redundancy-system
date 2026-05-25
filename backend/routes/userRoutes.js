/**
 * backend/routes/userRoutes.js
 * RESTful API route definitions for the Data Redundancy Removal System
 */

const express = require('express');
const router = express.Router();
const {
  submitUser,
  getAllUsers,
  checkDuplicate,
  getDuplicateLogs,
  getAnalytics,
} = require('../controllers/userController');

// ─── User Routes ───────────────────────────────────────────────────────────────
/**
 * @route   POST /api/users/submit
 * @desc    Submit a new user record (with duplicate detection)
 * @access  Public
 */
router.post('/submit', submitUser);

/**
 * @route   GET /api/users
 * @desc    Get all stored users (paginated)
 * @access  Admin
 * @query   page, limit
 */
router.get('/', getAllUsers);

/**
 * @route   GET /api/users/check-duplicate
 * @desc    Real-time duplicate email check
 * @access  Public
 * @query   email
 */
router.get('/check-duplicate', checkDuplicate);

/**
 * @route   GET /api/users/logs
 * @desc    Retrieve duplicate attempt logs
 * @access  Admin
 * @query   page, limit
 */
router.get('/logs', getDuplicateLogs);

/**
 * @route   GET /api/users/analytics
 * @desc    Get dashboard analytics summary
 * @access  Admin
 */
router.get('/analytics', getAnalytics);

module.exports = router;
