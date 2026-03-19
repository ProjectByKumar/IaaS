const express = require("express");
const router = express.Router();
const Interview = require("../models/Interview");
const authenticateToken = require("../middleware/auth");

// Create a new interview (Admin or Panelist)
router.post("/", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "admin" && req.user.role !== "panelist") {
      return res.status(403).json({ message: "Access denied" });
    }
    const {
      title,
      description,
      panelistId,
      candidateId,
      scheduledStart,
      scheduledEnd,
      platform,
    } = req.body;
    const interview = new Interview({
      title,
      description,
      panelistId,
      candidateId,
      scheduledStart,
      scheduledEnd,
      platform,
      meetingLink: `https://${platform}.example.com/meeting/${Date.now()}`, // Mock link (replace with real integration)
      meetingId: `meeting_${Date.now()}`,
      meetingPassword: `pass_${Date.now()}`,
    });
    await interview.save();
    res.status(201).json(interview);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Get interview details
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id)
      .populate("panelistId", "email firstName lastName")
      .populate("candidateId", "email firstName lastName");
    if (!interview) return res.status(404).json({ message: "Interview not found" });

    if (
      req.user.role !== "admin" &&
      req.user.id !== interview.panelistId._id.toString() &&
      req.user.id !== interview.candidateId._id.toString()
    ) {
      return res.status(403).json({ message: "Access denied" });
    }
    res.json(interview);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update interview (e.g., reschedule)
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ message: "Interview not found" });

    if (req.user.role !== "admin" && req.user.id !== interview.panelistId.toString()) {
      return res.status(403).json({ message: "Access denied" });
    }

    const { scheduledStart, scheduledEnd, status } = req.body;
    if (scheduledStart) interview.scheduledStart = scheduledStart;
    if (scheduledEnd) interview.scheduledEnd = scheduledEnd;
    if (status) interview.status = status;

    await interview.save();
    res.json(interview);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;