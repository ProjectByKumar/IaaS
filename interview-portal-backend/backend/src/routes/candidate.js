const User = require('../models/user');
const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const Candidate = require('../models/candidate');
const Panelist = require('../models/panelist');

// Validation middleware for candidates
const candidateValidation = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('technology').notEmpty().withMessage('Technology is required'),
  body('interviewDate').isISO8601().toDate().withMessage('Valid interview date is required'),
  body('status').optional().isIn(['Scheduled', 'Completed', 'Cancelled']).withMessage('Invalid status'),
  body('panelistId').optional().isMongoId().withMessage('Valid panelist ID is required'),
];

// Validate MongoDB ID in URL parameters
const validateId = [
  param('id').isMongoId().withMessage('Invalid ID format'),
];

const adminAuthMiddleware = auth('admin');
const candidateAuthMiddleware = auth('candidate');

// GET /api/candidate/interviews - Get the candidate's scheduled interviews
router.get('/interviews', candidateAuthMiddleware, async (req, res, next) => {
  try {
    // Assuming the candidate's email is linked to the User model
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const candidates = await Candidate.find({ email: user.email }).populate('panelist');
    if (!candidates || candidates.length === 0) {
      return res.status(404).json({ success: false, message: 'No interviews found for this candidate' });
    }

    res.json({ success: true, data: candidates });
  } catch (err) {
    next(err);
  }
});

// Admin-only routes for managing candidates
router.get('/', adminAuthMiddleware, async (req, res, next) => {
  try {
    const candidates = await Candidate.find().populate('panelist');
    res.json({ success: true, data: candidates });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
  try {
    const candidate = await Candidate.findById(req.params.id).populate('panelist');
    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Candidate not found' });
    }
    res.json({ success: true, data: candidate });
  } catch (err) {
    next(err);
  }
});

router.post('/', adminAuthMiddleware, candidateValidation, validate, async (req, res, next) => {
  try {
    if (req.body.panelistId) {
      const panelist = await Panelist.findById(req.body.panelistId);
      if (!panelist) {
        return res.status(400).json({ success: false, message: 'Panelist not found' });
      }
    }
    const candidate = new Candidate({
      name: req.body.name,
      email: req.body.email,
      technology: req.body.technology,
      interviewDate: req.body.interviewDate,
      status: req.body.status,
      panelist: req.body.panelistId,
    });
    const newCandidate = await candidate.save();
    res.status(201).json({ success: true, data: newCandidate });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', adminAuthMiddleware, validateId, candidateValidation, validate, async (req, res, next) => {
  try {
    if (req.body.panelistId) {
      const panelist = await Panelist.findById(req.body.panelistId);
      if (!panelist) {
        return res.status(400).json({ success: false, message: 'Panelist not found' });
      }
    }
    const candidate = await Candidate.findByIdAndUpdate(
      req.params.id,
      {
        name: req.body.name,
        email: req.body.email,
        technology: req.body.technology,
        interviewDate: req.body.interviewDate,
        status: req.body.status,
        panelist: req.body.panelistId,
      },
      { new: true, runValidators: true }
    );
    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Candidate not found' });
    }
    res.json({ success: true, data: candidate });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
  try {
    const candidate = await Candidate.findByIdAndDelete(req.params.id);
    if (!candidate) {
      return res.status(404).json({ success: false, message: 'Candidate not found' });
    }
    res.json({ success: true, message: 'Candidate deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;