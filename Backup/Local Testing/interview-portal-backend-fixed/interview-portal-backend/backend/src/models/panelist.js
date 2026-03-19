const mongoose = require('mongoose');

const panelistSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  expertise: { type: String, required: true },
  availability: { type: [Date] },
}, { timestamps: true });

module.exports = mongoose.models.Panelist || mongoose.model('Panelist', panelistSchema);