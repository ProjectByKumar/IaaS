const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth'); // Ensure this points to the middleware file
const User = require('../models/user'); // ✅ from inside routes/ or middleware/


const router = express.Router();

const updateUserValidation = [
  body('firstName').optional().notEmpty().withMessage('First name cannot be empty'),
  body('lastName').optional().notEmpty().withMessage('Last name cannot be empty'),
  body('email').optional().isEmail().withMessage('Valid email is required'),

  // NEW FIELDS
  body('state').optional().isString(),
  body('city').optional().isString(),
  body('experience').optional().isString(),
  body('domain').optional().isArray().withMessage('Domain must be an array'),
  body('resumeUrl').optional().isString(),
  body('keywords').optional().isString(),
  body('otpVerified').optional().isBoolean(),
];


const validateId = [
  param('id').isMongoId().withMessage('Invalid ID format'),
];

// Explicitly define the middleware
const authMiddleware = auth(); // For routes that don't require a specific role
const adminAuthMiddleware = auth('admin'); // For admin-only routes

router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

router.put('/me', authMiddleware, updateUserValidation, validate, async (req, res, next) => {
  try {
    const updates = {};
if (req.body.firstName) updates.firstName = req.body.firstName;
if (req.body.lastName) updates.lastName = req.body.lastName;
if (req.body.email) updates.email = req.body.email;
if (req.body.state) updates.state = req.body.state;
if (req.body.city) updates.city = req.body.city;
if (req.body.experience) updates.experience = req.body.experience;
if (Array.isArray(req.body.domain)) updates.domain = req.body.domain;
if (req.body.resumeUrl) updates.resumeUrl = req.body.resumeUrl;
if (req.body.keywords) updates.keywords = req.body.keywords;
if (typeof req.body.otpVerified === 'boolean') updates.otpVerified = req.body.otpVerified;


    if (updates.email) {
      const existingUser = await User.findOne({ email: updates.email, _id: { $ne: req.user.userId } });
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'Email already in use' });
      }
    }

    const user = await User.findByIdAndUpdate(req.user.userId, updates, {
      new: true,
      runValidators: true,
    }).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', adminAuthMiddleware, validateId, updateUserValidation, validate, async (req, res, next) => {
  try {
    const updates = {};
if (req.body.firstName) updates.firstName = req.body.firstName;
if (req.body.lastName) updates.lastName = req.body.lastName;
if (req.body.email) updates.email = req.body.email;
if (req.body.state) updates.state = req.body.state;
if (req.body.city) updates.city = req.body.city;
if (req.body.experience) updates.experience = req.body.experience;
if (Array.isArray(req.body.domain)) updates.domain = req.body.domain;
if (req.body.resumeUrl) updates.resumeUrl = req.body.resumeUrl;
if (req.body.keywords) updates.keywords = req.body.keywords;
if (typeof req.body.otpVerified === 'boolean') updates.otpVerified = req.body.otpVerified;


    if (updates.email) {
      const existingUser = await User.findOne({ email: updates.email, _id: { $ne: req.params.id } });
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'Email already in use' });
      }
    }

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;