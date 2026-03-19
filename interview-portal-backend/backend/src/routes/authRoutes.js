const express = require('express');
const router = express.Router();
const User = require('../models/user');
const bcrypt = require('bcryptjs');   // OR 'bcrypt' if you installed bcrypt
const jwt = require('jsonwebtoken');
const passport = require('passport');
const auth = require('../middleware/auth');
const Interview = require('../models/Interview');
const { body, param, query, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');
const { Parser } = require('json2csv');

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/resumes';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, 'resume-' + Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = /\.(pdf|doc|docx)$/i;
    if (allowed.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOC, DOCX allowed"));
    }
  }
});

// Rate limiter: 100 requests per hour per IP
const limiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 100,
  message: { success: false, message: 'Too many requests, please try again later' }
});

// Apply rate limiting to all routes
router.use(limiter);

// Configure transporter for email reminders
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // Use TLS
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});
console.log('Email User:', process.env.EMAIL_USER, 'Email Pass:', process.env.EMAIL_PASS ? 'Set' : 'Not Set');

// Google OAuth route
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get('/google/callback', passport.authenticate('google', { failureRedirect: '/api/auth/login' }),
  (req, res) => {
    const token = jwt.sign(
      { userId: req.user._id, role: req.user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    res.json({
      success: true,
      data: {
        token,
        user: {
          id: req.user._id,
          email: req.user.email,
          role: req.user.role,
          firstName: req.user.firstName,
          lastName: req.user.lastName,
        },
      },
    });
  },
  (err, req, res, next) => {
    console.error('Google Callback Error:', err.message, err.stack);
    res.status(500).json({ success: false, message: 'Google authentication failed' });
  }
);

// LinkedIn OAuth route
router.get('/linkedin', (req, res, next) => {
  console.log('LinkedIn Redirect Initiated - URL:', req.originalUrl);
  console.log('LinkedIn Redirect - Query:', req.query);
  passport.authenticate('linkedin', { scope: ['openid', 'profile', 'email'] })(req, res, next);
});

router.get('/linkedin/callback', passport.authenticate('linkedin', { failureRedirect: '/api/auth/login' }),
  (req, res) => {
    const token = jwt.sign(
      { userId: req.user._id, role: req.user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    res.json({
      success: true,
      data: {
        token,
        user: {
          id: req.user._id,
          email: req.user.email,
          role: req.user.role,
          firstName: req.user.firstName,
          lastName: req.user.lastName,
        },
      },
    });
  },
  (err, req, res, next) => {
    console.error('Callback Error:', err.message, err.stack);
    res.status(500).json({ success: false, message: 'failed to fetch user profile' });
  }
);

// GitHub OAuth route
router.get('/github', passport.authenticate('github', { scope: ['user:email'] }));

router.get('/github/callback', passport.authenticate('github', { failureRedirect: '/api/auth/login' }),
  (req, res) => {
    const token = jwt.sign(
      { userId: req.user._id, role: req.user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    res.json({
      success: true,
      data: {
        token,
        user: {
          id: req.user._id,
          email: req.user.email,
          role: req.user.role,
          firstName: req.user.firstName,
          lastName: req.user.lastName,
        },
      },
    });
  },
  (err, req, res, next) => {
    console.error('GitHub Callback Error:', err.message, err.stack);
    res.status(500).json({ success: false, message: 'GitHub authentication failed' });
  }
);

// ==================== FIXED REGISTER ROUTE WITH RESUME UPLOAD ====================
// ==================== FINAL WORKING REGISTER ROUTE ====================
// =============== FINAL 100% WORKING REGISTER ROUTE ===============
router.post('/register', upload.single('resume'), async (req, res) => {
  try {
    console.log("Received FormData:", req.body);
    console.log("Resume File:", req.file ? req.file.filename : "No file");

    const {
      contactNumber,
      password,
      companyName,
      state,
      city,
      experience,
      domain,
      keywords
    } = req.body;

    // Required fields
    if (!contactNumber || !password) {
      return res.status(400).json({ success: false, message: "Contact number and password are required" });
    }

    // Clean phone number (only digits, last 10)
    const phone = contactNumber.replace(/\D/g, "").slice(-10);
    if (phone.length !== 10) {
      return res.status(400).json({ success: false, message: "Invalid phone number" });
    }

    // Auto generate email
    const email = `${phone}@panelist.upgradesolutions.com`;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { "phone": phone }]
    });

    if (existingUser) {
      return res.status(400).json({ success: false, message: "This number is already registered" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create new panelist
    const newUser = new User({
      firstName: companyName || "Panelist",
      lastName: phone,
      email,
      phone,
      passwordHash,
      role: "panelist",
      companyName: companyName || "Upgrade Solutions",
      state: state || "",
      city: city || "",
      experience: experience || "0",
      domain: domain || "IT",
      keywords: keywords ? keywords.split(",").map(k => k.trim()) : [],
      resumeUrl: req.file ? `/uploads/resumes/${req.file.filename}` : null,
      profileCompleted: false,
      status: "active"
    });

    await newUser.save();

    console.log("Panelist registered successfully:", email);

    res.status(201).json({
      success: true,
      message: "Panelist registered successfully!",
      data: {
        userId: newUser._id,
        email: newUser.email,
        phone: newUser.phone
      }
    });

  } catch (error) {
    console.error("Registration ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Server error during registration",
      error: error.message
    });
  }
});

// ==================== ALL YOUR ORIGINAL ROUTES — EXACTLY PRESERVED ====================

// Example protected route using the auth middleware
router.get('/test-auth', auth('admin'), (req, res) => {
  res.json({ success: true, message: 'Authenticated as admin', user: req.user });
});

// Get current user profile
router.get('/users/me', auth(), async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-passwordHash -__v');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({
      success: true,
      data: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        status: user.status,
        profileCompleted: user.profileCompleted,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        lastLogin: user.lastLogin,
      },
    });
  } catch (err) {
    console.error('Profile Fetch Error:', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Add this below the existing routes
router.get('/admin-only', auth('admin'), (req, res) => {
  res.json({ success: true, message: 'Welcome, Admin!', user: req.user });
});

// Update current user profile
router.put('/users/me', auth(), async (req, res) => {
  try {
    const { firstName, lastName, profilePicture, status, expertise } = req.body;
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (profilePicture) user.profilePicture = profilePicture;
    if (status && ['active', 'inactive', 'suspended'].includes(status)) user.status = status;
    if (expertise && user.role === 'panelist') user.expertise = Array.isArray(expertise) ? expertise : [expertise];

    user.updatedAt = Date.now();
    await user.save();
    res.json({
      success: true,
      data: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profilePicture: user.profilePicture,
        role: user.role,
        status: user.status,
        expertise: user.expertise,
        updatedAt: user.updatedAt,
      },
    });
  } catch (err) {
    console.error('Profile Update Error:', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Create a new interview (accessible to admin or panelist)
router.post('/interviews', auth(['admin', 'panelist']),
  [
    body('title').notEmpty().withMessage('Title is required'),
    body('panelistId').notEmpty().withMessage('Panelist ID is required'),
    body('candidateId').notEmpty().withMessage('Candidate ID is required'),
    body('scheduledStart').isISO8601().toDate().withMessage('Valid start date is required'),
    body('scheduledEnd').isISO8601().toDate().withMessage('Valid end date is required'),
    body('platform').isIn(['teams', 'meet', 'zoom']).withMessage('Invalid platform'),
    body('technology').notEmpty().withMessage('Technology is required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    try {
      const { title, description, panelistId, candidateId, scheduledStart, scheduledEnd, platform, technology } = req.body;
      const now = new Date();
      // Parse input as local time (assumed IST) and convert to UTC
      const newStart = new Date(scheduledStart);
      const newEnd = new Date(scheduledEnd);
      // Adjust to UTC by subtracting 5 hours 30 minutes (IST offset)
      newStart.setHours(newStart.getHours() - 5, newStart.getMinutes() - 30);
      newEnd.setHours(newEnd.getHours() - 5, newEnd.getMinutes() - 30);
      if (newStart <= now) {
        return res.status(400).json({ success: false, message: 'Scheduled start must be after current time' });
      }
      if (newEnd <= newStart) {
        return res.status(400).json({ success: false, message: 'Scheduled end must be after start' });
      }

      // Check for scheduling conflicts in UTC
      const clashingInterviews = await Interview.find({
        panelistId,
        status: { $in: ['scheduled', 'ongoing'] },
        $or: [
          { scheduledStart: { $lte: newEnd }, scheduledEnd: { $gte: newStart } },
          { scheduledStart: { $gte: newStart }, scheduledEnd: { $lte: newEnd } }
        ]
      });
      if (clashingInterviews.length > 0) {
        return res.status(400).json({ success: false, message: 'Panelist has a scheduling conflict' });
      }

      const interview = new Interview({
        title,
        description,
        panelistId,
        candidateId,
        scheduledStart: newStart,
        scheduledEnd: newEnd,
        platform,
        technology,
        createdBy: req.user.userId,
        reminderTimeouts: []
      });
      const savedInterview = await interview.save();

      const reminderTimes = [
        { offset: -60, label: '1 hour' },
        { offset: -30, label: '30 minutes' },
        { offset: -15, label: '15 minutes' }
      ];

      const scheduleReminder = async (offset, label, interviewId) => {
        const reminderTime = new Date(scheduledStart);
        reminderTime.setMinutes(reminderTime.getMinutes() + offset);
        if (reminderTime > now) {
          const timeoutId = setTimeout(async () => {
            console.log(`Sending ${label} reminder for interview: ${title}`);
            const [panelist, candidate] = await Promise.all([
              User.findById(panelistId).select('email firstName'),
              User.findById(candidateId).select('email firstName')
            ]);
            if (!panelist || !candidate) {
              console.error('Panelist or candidate not found:', { panelistId, candidateId });
              return;
            }

            const recipients = [
              { email: panelist.email, name: panelist.firstName, role: 'Panelist' },
              { email: candidate.email, name: candidate.firstName, role: 'Candidate' }
            ];

            for (const recipient of recipients) {
              const mailOptions = {
                from: process.env.EMAIL_USER,
                to: recipient.email,
                subject: `Interview Reminder (${label} before)`,
                text: `Hello ${recipient.name},\n\nThis is a ${label} reminder for your interview "${title}" scheduled for ${scheduledStart} in your capacity as ${recipient.role}. Details: ${interview.meetingLink || 'TBD'}\n\nBest,\nInterview Portal Team`
              };
              try {
                await transporter.sendMail(mailOptions);
                console.log(`${label} reminder email sent successfully to: ${recipient.email}`);
              } catch (emailErr) {
                console.error(`Failed to send ${label} reminder email to ${recipient.email}:`, emailErr.message);
              }
            }
            await Interview.findByIdAndUpdate(interviewId, { $pull: { reminderTimeouts: timeoutId } });
          }, reminderTime - now);
          // Extract numeric timeout ID and store it
          const numericTimeoutId = timeoutId[Symbol.toPrimitive] ? timeoutId[Symbol.toPrimitive]() : timeoutId;
          await Interview.findByIdAndUpdate(interviewId, { $push: { reminderTimeouts: numericTimeoutId } });
        } else {
          console.log(`${label} reminder time is in the past, skipping for: ${title}`);
        }
      };

      for (const { offset, label } of reminderTimes) {
        await scheduleReminder(offset, label, savedInterview._id);
      }

      res.status(201).json({ success: true, data: savedInterview });
    } catch (err) {
      console.error('Interview Creation Error:', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

// Get all interviews (accessible to admin)
router.get('/interviews', auth('admin'), async (req, res) => {
  try {
    const interviews = await Interview.find()
      .populate({ path: 'panelistId', select: 'name email expertise' })
      .populate({ path: 'candidateId', select: 'email role' })
      .populate({ path: 'createdBy', select: 'email role' });
    res.json({ success: true, data: interviews });
  } catch (err) {
    console.error('Interview Fetch Error:', err.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}
);

// Update interview status (accessible to admin or panelist)
router.put('/interviews/:id', auth(['admin', 'panelist']),
  [
    param('id').isMongoId().withMessage('Invalid interview ID'),
    body('status').isIn(['scheduled', 'ongoing', 'completed', 'cancelled', 'missed']).withMessage('Invalid status')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    try {
      const { id } = req.params;
      const { status } = req.body;
      const interview = await Interview.findOne({ _id: id, __v: req.body.__v }); // Concurrency check
      if (!interview) {
        return res.status(404).json({ success: false, message: 'Interview not found or version mismatch' });
      }
      interview.status = status;
      interview.updatedAt = Date.now();
      const savedInterview = await interview.save();
      res.json({ success: true, data: savedInterview });
    } catch (err) {
      console.error('Interview Update Error:', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

// Reschedule interview (admin-only)
router.put('/interviews/:id/reschedule', auth('admin'),
  [
    param('id').isMongoId().withMessage('Invalid interview ID'),
    body('scheduledStart').isISO8601().toDate().withMessage('Valid start date is required'),
    body('scheduledEnd').isISO8601().toDate().withMessage('Valid end date is required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    try {
      const { id } = req.params;
      const { scheduledStart, scheduledEnd, title, description, platform, meetingLink, meetingId, meetingPassword, technology } = req.body;
      const now = new Date();

      // Validate interview exists
      const interview = await Interview.findById(id);
      if (!interview) {
        return res.status(404).json({ success: false, message: 'Interview not found' });
      }

      // Validate admin role (handled by auth middleware, but double-check)
      if (req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admins can reschedule interviews' });
      }

      // Validate new times are in the future
      const newStart = new Date(scheduledStart);
      const newEnd = new Date(scheduledEnd);
      if (newStart <= now) {
        return res.status(400).json({ success: false, message: 'Scheduled start must be in the future' });
      }
      if (newEnd <= newStart) {
        return res.status(400).json({ success: false, message: 'Scheduled end must be after start' });
      }

      // Check for panelist schedule clashes
      const clashingInterviews = await Interview.find({
        panelistId: interview.panelistId,
        _id: { $ne: id },
        status: { $in: ['scheduled', 'ongoing'] },
        $or: [
          { scheduledStart: { $lte: newEnd }, scheduledEnd: { $gte: newStart } },
          { scheduledStart: { $gte: newStart }, scheduledEnd: { $lte: newEnd } }
        ]
      });
      if (clashingInterviews.length > 0) {
        return res.status(400).json({ success: false, message: 'Panelist has a scheduling conflict' });
      }

      // Clear existing reminders using numeric timeoutIds
      interview.reminderTimeouts.forEach(timeoutId => clearTimeout(timeoutId));
      await Interview.findByIdAndUpdate(id, { reminderTimeouts: [] });

      // Update interview details
      interview.scheduledStart = newStart;
      interview.scheduledEnd = newEnd;
      if (title) interview.title = title;
      if (description) interview.description = description;
      if (platform) interview.platform = platform;
      if (meetingLink) interview.meetingLink = meetingLink;
      if (meetingId) interview.meetingId = meetingId;
      if (meetingPassword) interview.meetingPassword = meetingPassword;
      if (technology) interview.technology = technology;
      interview.updatedAt = Date.now();

      const savedInterview = await interview.save();

      // Reschedule reminders with numeric timeoutIds
      const reminderTimes = [
        { offset: -60, label: '1 hour' },
        { offset: -30, label: '30 minutes' },
        { offset: -15, label: '15 minutes' }
      ];

      const scheduleReminder = async (offset, label) => {
        const reminderTime = new Date(newStart);
        reminderTime.setMinutes(reminderTime.getMinutes() + offset);
        if (reminderTime > now) {
          const timeoutId = setTimeout(async () => {
            console.log(`Sending ${label} reminder for rescheduled interview: ${title}`);
            const [panelist, candidate] = await Promise.all([
              User.findById(interview.panelistId).select('email firstName'),
              User.findById(interview.candidateId).select('email firstName')
            ]);
            if (!panelist || !candidate) {
              console.error('Panelist or candidate not found:', { panelistId: interview.panelistId, candidateId: interview.candidateId });
              return;
            }

            const recipients = [
              { email: panelist.email, name: panelist.firstName, role: 'Panelist' },
              { email: candidate.email, name: candidate.firstName, role: 'Candidate' }
            ];

            for (const recipient of recipients) {
              const mailOptions = {
                from: process.env.EMAIL_USER,
                to: recipient.email,
                subject: `Interview Reminder (${label} before) - Rescheduled`,
                text: `Hello ${recipient.name},\n\nThis is a ${label} reminder for your rescheduled interview "${title}" now at ${newStart} in your capacity as ${recipient.role}. Details: ${interview.meetingLink || 'TBD'}\n\nBest,\nInterview Portal Team`
              };
              try {
                await transporter.sendMail(mailOptions);
                console.log(`${label} reminder email sent successfully to: ${recipient.email}`);
              } catch (emailErr) {
                console.error(`Failed to send ${label} reminder email to ${recipient.email}:`, emailErr.message);
              }
            }
            await Interview.findByIdAndUpdate(id, { $pull: { reminderTimeouts: timeoutId } });
          }, reminderTime - now);
          const numericTimeoutId = timeoutId[Symbol.toPrimitive] ? timeoutId[Symbol.toPrimitive]() : timeoutId;
          await Interview.findByIdAndUpdate(id, { $push: { reminderTimeouts: numericTimeoutId } });
        } else {
          console.log(`${label} reminder time is in the past, skipping for: ${title}`);
        }
      };

      for (const { offset, label } of reminderTimes) {
        await scheduleReminder(offset, label);
      }

      // Send candidate notification
      const candidate = await User.findById(interview.candidateId).select('email firstName');
      if (candidate) {
        const notificationOptions = {
          from: process.env.EMAIL_USER,
          to: candidate.email,
          subject: 'Interview Rescheduled',
          text: `Hello ${candidate.firstName},\n\nYour interview "${title}" has been rescheduled to ${newStart}. Details: ${interview.meetingLink || 'TBD'}\n\nBest,\nInterview Portal Team`
        };
        await transporter.sendMail(notificationOptions);
        console.log('Reschedule notification sent to candidate:', candidate.email);
      }

      res.json({ success: true, data: savedInterview });
    } catch (err) {
      console.error('Interview Reschedule Error:', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

// Submit feedback (accessible to panelist)
router.post('/interviews/:id/feedback', auth('panelist'),
  [
    param('id').isMongoId().withMessage('Invalid interview ID'),
    body('technicalKnowledge').isInt({ min: 1, max: 5 }).withMessage('Technical Knowledge must be 1-5'),
    body('problemSolving').isInt({ min: 1, max: 5 }).withMessage('Problem Solving must be 1-5'),
    body('communication').isInt({ min: 1, max: 5 }).withMessage('Communication must be 1-5'),
    body('cultureFit').isInt({ min: 1, max: 5 }).withMessage('Culture Fit must be 1-5'),
    body('recommendation').isIn(['Strong Hire', 'Hire', 'No Hire', 'On Hold']).withMessage('Invalid recommendation'),
    body('readyForNextRound').isBoolean().withMessage('Ready for next round must be boolean'),
    body('panelSummaryNotes').optional().isString().withMessage('Panel summary notes must be a string'),
    body('concerns').optional().isString().withMessage('Concerns must be a string'),
    body('followUpAreas').optional().isString().withMessage('Follow-up areas must be a string'),
    body('alternateRoleSuggestion').isBoolean().withMessage('Alternate role suggestion must be boolean'),
    body('alternateRoleSpecify').if(body('alternateRoleSuggestion').equals(true)).notEmpty().withMessage('Alternate role must be specified if suggested'),
    body('codeReviewRating').optional().isInt({ min: 1, max: 5 }).withMessage('Code review rating must be 1-5'),
    body('codeReviewComment').optional().isString().withMessage('Code review comment must be a string')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    try {
      const interview = await Interview.findById(req.params.id).populate('panelistId candidateId');
      if (!interview) return res.status(404).json({ success: false, message: 'Interview not found' });
      if (interview.panelistId._id.toString() !== req.user.userId) {
        return res.status(403).json({ success: false, message: 'Unauthorized' });
      }
      const now = new Date();
      if (now < interview.scheduledEnd) {
        return res.status(403).json({ success: false, message: 'Feedback can only be submitted after the interview ends' });
      }
      if (interview.feedback && interview.feedback.submittedBy) {
        return res.status(400).json({ success: false, message: 'Feedback already submitted' });
      }
      interview.feedback = {
        technicalKnowledge: req.body.technicalKnowledge,
        problemSolving: req.body.problemSolving,
        communication: req.body.communication,
        cultureFit: req.body.cultureFit,
        recommendation: req.body.recommendation,
        readyForNextRound: req.body.readyForNextRound,
        panelSummaryNotes: req.body.panelSummaryNotes,
        concerns: req.body.concerns,
        followUpAreas: req.body.followUpAreas,
        alternateRoleSuggestion: req.body.alternateRoleSuggestion,
        alternateRoleSpecify: req.body.alternateRoleSpecify,
        comments: {
          technicalKnowledgeComment: req.body.comments?.technicalKnowledgeComment,
          problemSolvingComment: req.body.comments?.problemSolvingComment,
          communicationComment: req.body.comments?.communicationComment,
          cultureFitComment: req.body.comments?.cultureFitComment,
          codeReviewComment: req.body.codeReviewComment,
          codeReviewRating: req.body.codeReviewRating
        },
        submittedBy: req.user.userId
      };
      await interview.save();
      res.json({ success: true, data: interview });
    } catch (err) {
      console.error('Feedback Submission Error:', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

// Submit code (accessible to candidate)
router.post('/interviews/:id/code', auth('candidate'),
  [
    param('id').isMongoId().withMessage('Invalid interview ID'),
    body('language').notEmpty().withMessage('Language is required'),
    body('code').notEmpty().withMessage('Code is required'),
    body('question').notEmpty().withMessage('Question is required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    try {
      const interview = await Interview.findById(req.params.id).populate('candidateId');
      if (!interview) return res.status(404).json({ success: false, message: 'Interview not found' });
      if (interview.candidateId._id.toString() !== req.user.userId) {
        return res.status(403).json({ success: false, message: 'Unauthorized' });
      }
      if (interview.status !== 'ongoing') {
        return res.status(400).json({ success: false, message: 'Code submission only allowed during ongoing interviews' });
      }

      interview.codeSubmissions.push({
        language: req.body.language,
        code: req.body.code,
        question: req.body.question
      });
      await interview.save();

      res.json({ success: true, data: interview });
    } catch (err) {
      console.error('Code Submission Error:', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

// Get analytics (admin-only)
router.get('/analytics', auth('admin'),
  [
    query('startDate').optional().isISO8601().toDate().withMessage('Valid start date required'),
    query('endDate').optional().isISO8601().toDate().withMessage('Valid end date required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    try {
      const { startDate, endDate } = req.query;
      const now = new Date();
      const defaultStart = new Date(now.setDate(now.getDate() - 30)); // Default to last 30 days
      const filter = {
        createdAt: {
          $gte: startDate ? new Date(startDate) : defaultStart,
          $lte: endDate ? new Date(endDate) : new Date()
        }
      };

      // Aggregation pipeline
      const analytics = await Interview.aggregate([
        { $match: filter },
        {
          $facet: {
            totalInterviews: [{ $count: 'count' }],
            completionRate: [
              {
                $group: {
                  _id: null,
                  completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
                  scheduled: { $sum: { $cond: [{ $in: ['$status', ['scheduled', 'ongoing', 'completed']] }, 1, 0] } }
                }
              },
              {
                $project: {
                  rate: { $multiply: [{ $divide: ['$completed', '$scheduled'] }, 100] },
                  completed: 1,
                  scheduled: 1
                }
              }
            ],
            noShowsByPanelist: [
              {
                $match: {
                  status: 'missed',
                  actualStart: { $exists: false }
                }
              },
              {
                $group: {
                  _id: '$panelistId',
                  count: { $sum: 1 }
                }
              },
              { $sort: { count: -1 } },
              { $limit: 5 }
            ],
            lateJoins: [
              {
                $match: {
                  status: { $in: ['completed', 'ongoing'] },
                  actualStart: { $exists: true },
                  $expr: { $gt: ['$actualStart', '$scheduledStart'] }
                }
              },
              {
                $project: {
                  lateMinutes: {
                    $divide: [{ $subtract: ['$actualStart', '$scheduledStart'] }, 60000] // Convert ms to minutes
                  }
                }
              },
              {
                $group: {
                  _id: null,
                  avgLateMinutes: { $avg: '$lateMinutes' },
                  maxLateMinutes: { $max: '$lateMinutes' }
                }
              }
            ],
            shortDuration: [
              {
                $match: {
                  status: 'completed',
                  actualStart: { $exists: true },
                  actualEnd: { $exists: true }
                }
              },
              {
                $project: {
                  isShort: {
                    $lt: [
                      { $subtract: ['$actualEnd', '$actualStart'] },
                      { $subtract: ['$scheduledEnd', '$scheduledStart'] }
                    ]
                  }
                }
              },
              {
                $group: {
                  _id: null,
                  shortCount: { $sum: { $cond: ['$isShort', 1, 0] } },
                  totalCount: { $sum: 1 }
                }
              },
              {
                $project: {
                  percentage: { $multiply: [{ $divide: ['$shortCount', '$totalCount'] }, 100] }
                }
              }
            ]
          }
        },
        {
          $project: {
            totalInterviews: { $arrayElemAt: ['$totalInterviews.count', 0] },
            completionRate: { $arrayElemAt: ['$completionRate.rate', 0] },
            noShowsByPanelist: '$noShowsByPanelist',
            avgLateMinutes: { $arrayElemAt: ['$lateJoins.avgLateMinutes', 0] },
            maxLateMinutes: { $arrayElemAt: ['$lateJoins.maxLateMinutes', 0] },
            shortDurationPercentage: { $arrayElemAt: ['$shortDuration.percentage', 0] }
          }
        }
      ]).exec();

      const result = analytics[0] || {
        totalInterviews: 0,
        completionRate: 0,
        noShowsByPanelist: [],
        avgLateMinutes: 0,
        maxLateMinutes: 0,
        shortDurationPercentage: 0
      };

      res.json({ success: true, data: result });
    } catch (err) {
      console.error('Analytics Fetch Error:', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

router.get('/analytics/export', auth('admin'),
  [
    query('startDate').optional().isISO8601().toDate().withMessage('Valid start date required'),
    query('endDate').optional().isISO8601().toDate().withMessage('Valid end date required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    try {
      const { startDate, endDate } = req.query;
      const now = new Date();
      const defaultStart = new Date(now.setDate(now.getDate() - 30));
      const filter = {
        createdAt: {
          $gte: startDate ? new Date(startDate) : defaultStart,
          $lte: endDate ? new Date(endDate) : new Date()
        }
      };

      const analytics = await Interview.aggregate([
        { $match: filter },
        {
          $facet: {
            totalInterviews: [{ $count: 'count' }],
            completionRate: [
              {
                $group: {
                  _id: null,
                  completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
                  scheduled: { $sum: { $cond: [{ $in: ['$status', ['scheduled', 'ongoing', 'completed']] }, 1, 0] } }
                }
              },
              {
                $project: {
                  rate: { $multiply: [{ $divide: ['$completed', '$scheduled'] }, 100] },
                  completed: 1,
                  scheduled: 1
                }
              }
            ],
            noShowsByPanelist: [
              {
                $match: { status: 'missed', actualStart: { $exists: false } }
              },
              {
                $group: {
                  _id: '$panelistId',
                  count: { $sum: 1 }
                }
              },
              { $sort: { count: -1 } },
              { $limit: 5 }
            ],
            lateJoins: [
              {
                $match: {
                  status: { $in: ['completed', 'ongoing'] },
                  actualStart: { $exists: true },
                  $expr: { $gt: ['$actualStart', '$scheduledStart'] }
                }
              },
              {
                $project: {
                  lateMinutes: { $divide: [{ $subtract: ['$actualStart', '$scheduledStart'] }, 60000] }
                }
              },
              {
                $group: {
                  _id: null,
                  avgLateMinutes: { $avg: '$lateMinutes' },
                  maxLateMinutes: { $max: '$lateMinutes' }
                }
              }
            ],
            shortDuration: [
              {
                $match: {
                  status: 'completed',
                  actualStart: { $exists: true },
                  actualEnd: { $exists: true }
                }
              },
              {
                $project: {
                  isShort: {
                    $lt: [
                      { $subtract: ['$actualEnd', '$actualStart'] },
                      { $subtract: ['$scheduledEnd', '$scheduledStart'] }
                    ]
                  }
                }
              },
              {
                $group: {
                  _id: null,
                  shortCount: { $sum: { $cond: ['$isShort', 1, 0] } },
                  totalCount: { $sum: 1 }
                }
              },
              {
                $project: {
                  percentage: { $multiply: [{ $divide: ['$shortCount', '$totalCount'] }, 100] }
                }
              }
            ]
          }
        },
        {
          $project: {
            totalInterviews: { $arrayElemAt: ['$totalInterviews.count', 0] },
            completionRate: { $arrayElemAt: ['$completionRate.rate', 0] },
            noShowsByPanelist: '$noShowsByPanelist',
            avgLateMinutes: { $arrayElemAt: ['$lateJoins.avgLateMinutes', 0] },
            maxLateMinutes: { $arrayElemAt: ['$lateJoins.maxLateMinutes', 0] },
            shortDurationPercentage: { $arrayElemAt: ['$shortDuration.percentage', 0] }
          }
        }
      ]).exec();

      const result = analytics[0] || {
        totalInterviews: 0,
        completionRate: 0,
        noShowsByPanelist: [],
        avgLateMinutes: 0,
        maxLateMinutes: 0,
        shortDurationPercentage: 0
      };

      const parser = new Parser();
      const csv = parser.parse([{
        TotalInterviews: result.totalInterviews,
        CompletionRate: `${result.completionRate}%`,
        NoShowsByPanelist: result.noShowsByPanelist.map(p => `${p._id}: ${p.count}`).join(', '),
        AvgLateMinutes: result.avgLateMinutes,
        MaxLateMinutes: result.maxLateMinutes,
        ShortDurationPercentage: `${result.shortDurationPercentage}%`
      }]);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="analytics.csv"');
      res.status(200).send(csv);
    } catch (err) {
      console.error('Analytics Export Error:', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

router.get('/interviews/export/panelist/:panelistId', auth('admin'),
  [
    param('panelistId').isMongoId().withMessage('Valid panelist ID required'),
    query('period').optional().isIn(['1', '2', '3']).withMessage('Period must be 1, 2, or 3 months')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    try {
      const { panelistId } = req.params;
      const period = parseInt(req.query.period) || 1;
      const now = new Date();
      const startDate = new Date(now.setMonth(now.getMonth() - period * 1));

      const interviews = await Interview.find({
        panelistId,
        createdAt: { $gte: startDate, $lte: new Date() }
      }).populate('candidateId', 'firstName lastName role');

      const parser = new Parser();
      const csv = parser.parse(interviews.map(i => ({
        Title: i.title,
        Status: i.status,
        StatusDetails: i.status === 'completed' && i.actualStart && i.actualEnd ? 'Successfully Done' : i.status,
        ScheduledStart: i.scheduledStart,
        ScheduledEnd: i.scheduledEnd,
        ActualStart: i.actualStart || 'N/A',
        ActualEnd: i.actualEnd || 'N/A',
        CandidateName: `${i.candidateId?.firstName || 'N/A'} ${i.candidateId?.lastName || ''}`.trim(),
        Role: i.candidateId?.role || 'N/A'
      })));

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="interviews_panelist_${panelistId}_${period}month.csv"`);
      res.status(200).send(csv);
    } catch (err) {
      console.error('Interviews Export Error:', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

router.get('/interviews/export/all', auth('admin'),
  [
    query('period').optional().isIn(['1', '2', '3']).withMessage('Period must be 1, 2, or 3 months')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    try {
      const period = parseInt(req.query.period) || 1;
      const now = new Date();
      const startDate = new Date(now.setMonth(now.getMonth() - period * 1));

      const interviews = await Interview.find({
        createdAt: { $gte: startDate, $lte: new Date() }
      }).populate('candidateId', 'firstName lastName role');

      const parser = new Parser();
      const csv = parser.parse(interviews.map(i => ({
        Title: i.title,
        Status: i.status,
        StatusDetails: i.status === 'completed' && i.actualStart && i.actualEnd ? 'Successfully Done' : i.status,
        ScheduledStart: i.scheduledStart,
        ScheduledEnd: i.scheduledEnd,
        ActualStart: i.actualStart || 'N/A',
        ActualEnd: i.actualEnd || 'N/A',
        CandidateName: `${i.candidateId?.firstName || 'N/A'} ${i.candidateId?.lastName || ''}`.trim(),
        Role: i.candidateId?.role || 'N/A',
        PanelistId: i.panelistId
      })));

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="interviews_all_${period}month.csv"`);
      res.status(200).send(csv);
    } catch (err) {
      console.error('Interviews Export Error:', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

router.get('/alerts', auth('admin'),
  [
    query('period').optional().isIn(['1', '2', '3']).withMessage('Period must be 1, 2, or 3 months')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    try {
      const period = parseInt(req.query.period) || 1;
      const now = new Date();
      const startDate = new Date(now.setMonth(now.getMonth() - period * 1));

      const interviews = await Interview.find({
        createdAt: { $gte: startDate, $lte: now },
        status: { $in: ['missed', 'completed', 'ongoing'] }
      }).select('panelistId status actualStart scheduledStart actualEnd scheduledEnd');

      const alerts = [];
      const panelistStats = {};

      interviews.forEach(i => {
        if (!panelistStats[i.panelistId]) panelistStats[i.panelistId] = { noShows: 0, lateMinutes: [], shortDurations: 0, total: 0 };
        panelistStats[i.panelistId].total += 1;

        if (i.status === 'missed' && !i.actualStart) {
          panelistStats[i.panelistId].noShows += 1;
        } else if (i.actualStart && i.actualStart > i.scheduledStart) {
          const lateMinutes = Math.round((i.actualStart - i.scheduledStart) / 60000);
          panelistStats[i.panelistId].lateMinutes.push(lateMinutes);
        }
        if (i.actualEnd && i.actualStart && (i.actualEnd - i.actualStart) < (i.scheduledEnd - i.scheduledStart)) {
          panelistStats[i.panelistId].shortDurations += 1;
        }
      });

      for (const [panelistId, stats] of Object.entries(panelistStats)) {
        const avgLateMinutes = stats.lateMinutes.length ? Math.round(stats.lateMinutes.reduce((a, b) => a + b, 0) / stats.lateMinutes.length) : 0;
        if (stats.noShows > 2) alerts.push({ panelistId, type: 'No-Shows', count: stats.noShows });
        if (avgLateMinutes > 15) alerts.push({ panelistId, type: 'Late Joins', avgMinutes: avgLateMinutes });
        if (stats.shortDurations / stats.total > 0.5) alerts.push({ panelistId, type: 'Short Durations', percentage: Math.round((stats.shortDurations / stats.total) * 100) });
      }

      res.json({ success: true, data: alerts });
    } catch (err) {
      console.error('Alerts Fetch Error:', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

router.get('/panelists/availability', auth('admin'),
  [
    query('startDate').optional().isISO8601().toDate().withMessage('Valid start date required'),
    query('endDate').optional().isISO8601().toDate().withMessage('Valid end date required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    try {
      const { startDate, endDate } = req.query;
      const now = new Date();
      const defaultStart = new Date(now);
      const defaultEnd = new Date(now.setDate(now.getDate() + 7));
      const rangeStart = startDate ? new Date(startDate) : defaultStart;
      const rangeEnd = endDate ? new Date(endDate) : defaultEnd;

      if (rangeEnd <= rangeStart) {
        return res.status(400).json({ success: false, message: 'End date must be after start date' });
      }

      const interviews = await Interview.find({
        scheduledStart: { $gte: rangeStart, $lte: rangeEnd },
        status: { $in: ['scheduled', 'ongoing'] }
      }).select('panelistId scheduledStart scheduledEnd');

      const availability = {};
      interviews.forEach(i => {
        if (!availability[i.panelistId]) availability[i.panelistId] = [];
        availability[i.panelistId].push({ start: i.scheduledStart, end: i.scheduledEnd });
      });

      res.json({ success: true, data: availability });
    } catch (err) {
      console.error('Availability Fetch Error:', err.message);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

// ==================== END OF FILE ====================
module.exports = router;