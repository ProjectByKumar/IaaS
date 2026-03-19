const User = require('../models/user');
const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate'); // Keeping your current import path
const auth = require('../middleware/auth');
const Panelist = require('../models/panelist');
const Candidate = require('../models/candidate');

// Validation middleware for panelists
const panelistValidation = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('expertise').notEmpty().withMessage('Expertise is required'),
  body('availability').optional().isArray().withMessage('Availability must be an array of dates'),
  body('availability.*').optional().isISO8601().toDate().withMessage('Each availability entry must be a valid date'),
];

// Validate MongoDB ID in URL parameters
const validateId = [
  param('id').isMongoId().withMessage('Invalid ID format'),
];

const adminAuthMiddleware = auth('admin');
const panelistAuthMiddleware = auth('panelist');

// GET /api/panelist/dashboard - Get the panelist's dashboard (upcoming interviews)
router.get('/dashboard', panelistAuthMiddleware, async (req, res, next) => {
  try {
    // Assuming the panelist's email is linked to the User model
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const panelist = await Panelist.findOne({ email: user.email });
    if (!panelist) {
      return res.status(404).json({ success: false, message: 'Panelist not found' });
    }

    const upcomingInterviews = await Candidate.find({
      panelist: panelist._id,
      interviewDate: { $gte: new Date() },
      status: 'Scheduled',
    }).populate('panelist');

    res.json({
      success: true,
      data: {
        panelist,
        upcomingInterviews,
      },
    });
  } catch (err) {
    console.error('Error in /api/panelist/dashboard:', err); // Added error logging
    next(err);
  }
});

// Admin-only routes for managing panelists
router.get('/', adminAuthMiddleware, async (req, res, next) => {
  try {
    const panelists = await Panelist.find();
    res.json({ success: true, data: panelists });
  } catch (err) {
    console.error('Error in /api/panelist:', err); // Added error logging
    next(err);
  }
});

router.get('/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
  try {
    const panelist = await Panelist.findById(req.params.id);
    if (!panelist) {
      return res.status(404).json({ success: false, message: 'Panelist not found' });
    }
    res.json({ success: true, data: panelist });
  } catch (err) {
    console.error('Error in /api/panelist/:id (GET):', err); // Added error logging
    next(err);
  }
});

router.post('/', adminAuthMiddleware, panelistValidation, validate, async (req, res, next) => {
  try {
    const panelist = new Panelist({
      name: req.body.name,
      email: req.body.email,
      expertise: req.body.expertise,
      availability: req.body.availability,
    });
    const newPanelist = await panelist.save();
    res.status(201).json({ success: true, data: newPanelist });
  } catch (err) {
    console.error('Error in /api/panelist (POST):', err); // Added error logging
    next(err);
  }
});

router.put('/:id', adminAuthMiddleware, validateId, panelistValidation, validate, async (req, res, next) => {
  try {
    const panelist = await Panelist.findByIdAndUpdate(
      req.params.id,
      {
        name: req.body.name,
        email: req.body.email,
        expertise: req.body.expertise,
        availability: req.body.availability,
      },
      { new: true, runValidators: true }
    );
    if (!panelist) {
      return res.status(404).json({ success: false, message: 'Panelist not found' });
    }
    res.json({ success: true, data: panelist });
  } catch (err) {
    console.error('Error in /api/panelist/:id (PUT):', err); // Added error logging
    next(err);
  }
});

router.delete('/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
  try {
    const panelist = await Panelist.findByIdAndDelete(req.params.id);
    if (!panelist) {
      return res.status(404).json({ success: false, message: 'Panelist not found' });
    }
    res.json({ success: true, message: 'Panelist deleted' });
  } catch (err) {
    console.error('Error in /api/panelist/:id (DELETE):', err); // Added error logging
    next(err);
  }
});

module.exports = router;