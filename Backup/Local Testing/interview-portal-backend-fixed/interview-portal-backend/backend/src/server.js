  require('dotenv').config();
  const path = require('path');
  const dotenv = require('dotenv');
  const rateLimit = require('express-rate-limit');
   
  console.log('Loaded .env - MONGO_URI:', process.env.MONGO_URI);
  console.log('Loaded .env - EMAIL_USER:', process.env.EMAIL_USER);
  const express = require('express');
  const cors = require('cors');
  const mongoose = require('mongoose');
  const session = require('express-session');
  const MongoStore = require('connect-mongo');
  const passport = require('passport');
  const { body, param } = require('express-validator');
  const validate = require('./middleware/validate');
  const errorHandler = require('./middleware/errorHandler');
  // Import the two sets of authentication routes:
  //  - authRoutes: contains auxiliary auth endpoints (OAuth callbacks, registration, profile, etc.)
  //  - authLoginRoutes: contains core login/registration/password routes from auth.js
  const authRoutes = require('./routes/authRoutes');
  const authLoginRoutes = require('./routes/auth');
  const auth = require('./middleware/auth');

  const userRoutes = require('./routes/users');
  const Candidate = require('./models/candidate');
  const Panelist = require('./models/panelist');
  const candidateRoutes = require('./routes/candidate');
  const panelistRoutes = require('./routes/panelist');

  console.log('Server Timezone:', Intl.DateTimeFormat().resolvedOptions().timeZone);
  const envPath = path.resolve(__dirname, '.env');
  console.log('Attempting to load .env from:', envPath);
  const result = dotenv.config({ path: envPath });
  if (result.error) {
    console.error('Error loading .env:', result.error);
  } else {
    console.log('Environment variables loaded:', result.parsed);
  }

  console.log('MONGO_URI from .env:', process.env.MONGO_URI);
  console.log('PORT from .env:', process.env.PORT);
  console.log('SESSION_SECRET from .env:', process.env.SESSION_SECRET); // Added for verification
  console.log('Current working directory:', process.cwd());
  console.log('Resolved .env path:', path.resolve(__dirname, '.env'));

  const app = express();

// Enable CORS for frontend
app.use(cors({
  origin: 'http://localhost:3001',
  credentials: true
}));

  app.use(express.json());




  // Configure session middleware
  app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGO_URI,
      collectionName: 'sessions',
      ttl: 24 * 60 * 60, // Session expiration in seconds (1 day)
    }),
    cookie: { maxAge: 24 * 60 * 60 * 1000 }, // 1 day
  }));

  // Initialize Passport
  app.use(passport.initialize());
  app.use(passport.session());
  require('./config/passport'); // Load Passport configuration (to be created)

  // Rate limiting for auth routes
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: {
      success: false,
      message: 'Too many requests from this IP, please try again after 15 minutes',
    },
  });

  if (!process.env.MONGO_URI || !process.env.SESSION_SECRET) {
    console.error('❌ MONGO_URI or SESSION_SECRET is not defined. Please check your .env file.');
    process.exit(1);
  }
  mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch(err => console.error('❌ MongoDB connection error:', err));

  // Routes
  // Mount both authentication routers.  `authRoutes` handles OAuth and user/profile routes,
  // while `authLoginRoutes` handles login, registration, and password management.
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/auth', authLimiter, authLoginRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/candidate', candidateRoutes);
  app.use('/api/panelist', panelistRoutes);

  // Validation middleware for candidates
  const candidateValidation = [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('technology').notEmpty().withMessage('Technology is required'),
    body('interviewDate').isISO8601().toDate().withMessage('Valid interview date is required'),
    body('status').optional().isIn(['Scheduled', 'Completed', 'Cancelled']).withMessage('Invalid status'),
    body('panelistId').optional().isMongoId().withMessage('Valid panelist ID is required'),
  ];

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

  // Explicitly define the admin middleware
  const adminAuthMiddleware = auth('admin');

  // Candidate Routes (protected)
  app.get('/api/candidates', adminAuthMiddleware, async (req, res, next) => {
    try {
      const candidates = await Candidate.find().populate('panelist');
      res.json({ success: true, data: candidates });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/candidates/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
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

  app.post('/api/candidates', adminAuthMiddleware, candidateValidation, validate, async (req, res, next) => {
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

  app.put('/api/candidates/:id', adminAuthMiddleware, validateId, candidateValidation, validate, async (req, res, next) => {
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

  app.delete('/api/candidates/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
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

  // Panelist Routes (protected)
  app.get('/api/panelists', adminAuthMiddleware, async (req, res, next) => {
    try {
      const panelists = await Panelist.find();
      res.json({ success: true, data: panelists });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/panelists/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
    try {
      const panelist = await Panelist.findById(req.params.id);
      if (!panelist) {
        return res.status(404).json({ success: false, message: 'Panelist not found' });
      }
      res.json({ success: true, data: panelist });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/panelists', adminAuthMiddleware, panelistValidation, validate, async (req, res, next) => {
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
      next(err);
    }
  });

  app.put('/api/panelists/:id', adminAuthMiddleware, validateId, panelistValidation, validate, async (req, res, next) => {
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
      next(err);
    }
  });

  app.delete('/api/panelists/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
    try {
      const panelist = await Panelist.findByIdAndDelete(req.params.id);
      if (!panelist) {
        return res.status(404).json({ success: false, message: 'Panelist not found' });
      }
      res.json({ success: true, message: 'Panelist deleted' });
    } catch (err) {
      next(err);
    }
  });

  app.use(errorHandler);

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
  });