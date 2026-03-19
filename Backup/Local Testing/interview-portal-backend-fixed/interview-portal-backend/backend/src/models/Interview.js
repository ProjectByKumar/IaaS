const mongoose = require("mongoose");

const interviewSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  panelistId: { type: mongoose.Schema.Types.ObjectId, ref: "Panelist", required: true },
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  scheduledStart: { type: Date, required: true },
  scheduledEnd: { type: Date, required: true },
  actualStart: Date,
  actualEnd: Date,
  status: {
    type: String,
    enum: ["scheduled", "ongoing", "completed", "cancelled", "missed"],
    default: "scheduled",
  },
  platform: { type: String, enum: ["teams", "meet", "zoom"], required: true },
  meetingLink: String,
  meetingId: String,
  meetingPassword: String,
  technology: { type: String, required: true },
  feedback: {
    technicalKnowledge: Number,
    problemSolving: Number,
    communication: Number,
    cultureFit: Number,
    recommendation: {
      type: String,
      enum: ["Strong Hire", "Hire", "No Hire", "On Hold"]
    },
    readyForNextRound: { type: Boolean },
    panelSummaryNotes: String,
    concerns: String,
    followUpAreas: String,
    alternateRoleSuggestion: { type: Boolean },
    alternateRoleSpecify: String,
    comments: {
      technicalKnowledgeComment: String,
      problemSolvingComment: String,
      communicationComment: String,
      cultureFitComment: String,
      codeReviewComment: String, // Added for code review comments
      codeReviewRating: { type: Number, min: 1, max: 5 } // Added for code review rating
    },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    submittedAt: { type: Date, default: Date.now }
  },
  codeSubmissions: [
    {
      language: String,
      code: String,
      question: String,
      submittedAt: { type: Date, default: Date.now },
    },
  ],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  reminderTimeouts: [{ type: Number }] // Added to track setTimeout IDs
});

interviewSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

const Interview = mongoose.models.Interview || mongoose.model("Interview", interviewSchema);
module.exports = Interview;