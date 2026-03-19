const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// In models/user.js:

const userSchema = new mongoose.Schema({
  // existing fields…
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'panelist', 'candidate'], default: 'candidate' },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  expertise: { type: [String], default: [] },
  profilePicture: { type: String },
  // NEW OPTIONAL FIELDS FOR PANELISTS
  // Extra fields for panelists (all optional)
phone: { type: String, default: "" },
companyName: { type: String, default: "" },
state: { type: String, default: "" },
city: { type: String, default: "" },
experience: { type: String, default: "" },
domain: { type: String, default: "" },      // 'IT' or 'Non‑IT'
keywords: {type: [String], default: [] },    // // ← THIS ALLOWS ARRAY OF STRINGS
resumeUrl: { type: String, default: "" },
otpVerified: { type: Boolean, default: false },


  profileCompleted: { type: Boolean, default: false },
  status: { type: String, enum: ['active','inactive','suspended'], default: 'active' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});


// Index for email
userSchema.index({ email: 1 });

userSchema.pre('save', async function (next) {
  this.updatedAt = Date.now();
 // Hash only if passwordHash is present, modified, and not already a bcrypt hash
    const hash = this.passwordHash;
  if (
    this.isModified('passwordHash') &&
    hash &&
    !(hash.startsWith('$2a$') || hash.startsWith('$2b$'))
  ) {
    this.passwordHash = await bcrypt.hash(hash, 10);
  }
  next();
});

userSchema.methods.comparePassword = async function (password) {
  if (!this.passwordHash) return false; // No password for OAuth users
  return await bcrypt.compare(password, this.passwordHash);
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);