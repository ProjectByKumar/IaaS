const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const rateLimit = require('express-rate-limit');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const passport = require('passport');
const { body, param } = require('express-validator');

const validate = require('./middleware/validate');
const errorHandler = require('./middleware/errorHandler');
const auth = require('./middleware/auth');

// Routes
const authRoutes = require('./routes/authRoutes');
const authLoginRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const candidateRoutes = require('./routes/candidate');
const panelistRoutes = require('./routes/panelist');
const uploadRoutes = require('./routes/uploadRoutes');

// Models
const Candidate = require('./models/candidate');
const Panelist = require('./models/panelist');

// Passport config
require('./config/passport');

// Console logs
console.log('Loaded .env - MONGO_URI:', process.env.MONGO_URI);
console.log('Email User:', process.env.EMAIL_USER);

const app = express();

// ==================== MIDDLEWARE (CORRECT ORDER) ====================
app.use(cors({
  origin: 'http://localhost:3001',
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true })); // THIS FIXES 400 ERROR

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGO_URI,
    collectionName: 'sessions',
    ttl: 24 * 60 * 60,
  }),
  cookie: { maxAge: 24 * 60 * 60 * 1000 },
}));

app.use(passport.initialize());
app.use(passport.session());

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes' },
});

// ==================== ROUTES ====================
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/auth', authLimiter, authLoginRoutes);
app.use('/api/users', userRoutes);
app.use('/api/candidate', candidateRoutes);
app.use('/api/panelist', panelistRoutes);
app.use('/api/upload', uploadRoutes);

// ==================== ADMIN MIDDLEWARE ====================
const adminAuthMiddleware = auth('admin');

// ==================== VALIDATIONS ====================
const candidateValidation = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('technology').notEmpty().withMessage('Technology is required'),
  body('interviewDate').isISO8601().toDate().withMessage('Valid interview date is required'),
  body('status').optional().isIn(['Scheduled', 'Completed', 'Cancelled']).withMessage('Invalid status'),
  body('panelistId').optional().isMongoId().withMessage('Valid panelist ID is required'),
];

const panelistValidation = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('expertise').notEmpty().withMessage('Expertise is required'),
  body('availability').optional().isArray().withMessage('Availability must be an array of dates'),
  body('availability.*').optional().isISO8601().toDate().withMessage('Each availability entry must be a valid date'),
];

const validateId = [param('id').isMongoId().withMessage('Invalid ID format')];

// ==================== CANDIDATE ROUTES (ADMIN ONLY) ====================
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
    if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found' });
    res.json({ success: true, data: candidate });
  } catch (err) {
    next(err);
  }
});

app.post('/api/candidates', adminAuthMiddleware, candidateValidation, validate, async (req, res, next) => {
  try {
    if (req.body.panelistId) {
      const panelist = await Panelist.findById(req.body.panelistId);
      if (!panelist) return res.status(400).json({ success: false, message: 'Panelist not found' });
    }
    const candidate = new Candidate(req.body);
    const saved = await candidate.save();
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    next(err);
  }
});

app.put('/api/candidates/:id', adminAuthMiddleware, validateId, candidateValidation, validate, async (req, res, next) => {
  try {
    if (req.body.panelistId) {
      const panelist = await Panelist.findById(req.body.panelistId);
      if (!panelist) return res.status(400).json({ success: false, message: 'Panelist not found' });
    }
    const candidate = await Candidate.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found' });
    res.json({ success: true, data: candidate });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/candidates/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
  try {
    const candidate = await Candidate.findByIdAndDelete(req.params.id);
    if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found' });
    res.json({ success: true, message: 'Candidate deleted' });
  } catch (err) {
    next(err);
  }
});

// ==================== PANELIST ROUTES (ADMIN ONLY) ====================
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
    if (!panelist) return res.status(404).json({ success: false, message: 'Panelist not found' });
    res.json({ success: true, data: panelist });
  } catch (err) {
    next(err);
  }
});

app.post('/api/panelists', adminAuthMiddleware, panelistValidation, validate, async (req, res, next) => {
  try {
    const panelist = new Panelist(req.body);
    const saved = await panelist.save();
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    next(err);
  }
});

app.put('/api/panelists/:id', adminAuthMiddleware, validateId, panelistValidation, validate, async (req, res, next) => {
  try {
    const panelist = await Panelist.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!panelist) return res.status(404).json({ success: false, message: 'Panelist not found' });
    res.json({ success: true, data: panelist });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/panelists/:id', adminAuthMiddleware, validateId, validate, async (req, res, next) => {
  try {
    const panelist = await Panelist.findByIdAndDelete(req.params.id);
    if (!panelist) return res.status(404).json({ success: false, message: 'Panelist not found' });
    res.json({ success: true, message: 'Panelist deleted' });
  } catch (err) {
    next(err);
  }
});

// ==================== ERROR HANDLER & SERVER START ====================
app.use(errorHandler);

if (!process.env.MONGO_URI || !process.env.SESSION_SECRET) {
  console.error('MONGO_URI or SESSION_SECRET is not defined. Check your .env file.');
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`Open registration → http://localhost:3001/register`);
});