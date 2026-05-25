/**
 * backend/middleware/validate.js
 * Input validation middleware using express-validator
 */

const { body, validationResult } = require('express-validator');

// Validation rules for user submission
const userValidationRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters')
    .escape(),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),

  body('phone')
    .optional()
    .trim()
    .isLength({ max: 20 }).withMessage('Phone number too long')
    .escape(),

  body('department')
    .optional()
    .trim()
    .isLength({ max: 50 }).withMessage('Department name too long')
    .escape(),
];

// Middleware to check validation result
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      code: 'VALIDATION_ERROR',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

module.exports = { userValidationRules, validate };
