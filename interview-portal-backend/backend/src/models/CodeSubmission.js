const mongoose = require('mongoose');

const codeSubmissionSchema = new mongoose.Schema({
  interview: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Interview',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  language: {
    type: String,
    enum: ['javascript', 'python'],
    required: true
  },
  code: {
    type: String,
    required: true
  },
  result: {
    type: String,
    default: 'pending' // e.g., 'pending', 'passed', 'failed', or output details
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('CodeSubmission', codeSubmissionSchema);
