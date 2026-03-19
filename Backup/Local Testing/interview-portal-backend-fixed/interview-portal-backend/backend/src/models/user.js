const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
  },
  passwordHash: {
    type: String,
    required: false, // Optional for OAuth users
  },
  role: {
    type: String,
    enum: ['admin', 'panelist', 'candidate'],
    required: true,
  },
  firstName: {
    type: String,
    required: true, // Enforced per spec
  },
  lastName: {
    type: String,
    required: true, // Enforced per spec
  },
  expertise: {
  type: [String],
  default: [],
},
  profilePicture: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  lastLogin: {
    type: Date,
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active',
  },
  profileCompleted: {
    type: Boolean,
    default: false,
  },
  isEmailVerified: {
    type: Boolean,
    default: false,
  },
  emailVerificationToken: {
    type: String,
    default: null,
  },
  emailVerificationTokenExpires: {
    type: Date,
    default: null,
  },
  resetPasswordToken: {
    type: String,
    default: null,
  },
  resetPasswordExpires: {
    type: Date,
    default: null,
  },
  provider: {
    type: String,
    enum: ['google', 'github', 'linkedin', 'local'],
    default: 'local',
  },
  providerId: {
    type: String,
    default: null,
  },
});

// Index for email
userSchema.index({ email: 1 });

userSchema.pre('save', async function (next) {
  this.updatedAt = Date.now();

  if (this.isModified('passwordHash') && this.passwordHash) {
    this.passwordHash = await bcrypt.hash(this.passwordHash, 10);
  }
  next();
});

userSchema.methods.comparePassword = async function (password) {
  if (!this.passwordHash) return false; // No password for OAuth users
  return await bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);