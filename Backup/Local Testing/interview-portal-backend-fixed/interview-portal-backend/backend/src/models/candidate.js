const mongoose = require('mongoose');

const candidateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  technology: { type: String, required: true },
  interviewDate: { type: Date, required: true },
  status: { type: String, enum: ['Scheduled', 'Completed', 'Cancelled'], default: 'Scheduled' },
  panelist: { type: mongoose.Schema.Types.ObjectId, ref: 'Panelist' },
}, { timestamps: true });

module.exports = mongoose.models.Candidate || mongoose.model('Candidate', candidateSchema);