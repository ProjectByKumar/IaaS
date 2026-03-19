const express = require("express");
const router = express.Router();
const { upload } = require("../config/cloudinary");  // corrected path

// Handle resume uploads with Cloudinary
router.post("/resume", upload.single("resume"), (req, res) => {
  if (!req.file || !req.file.path) {
    return res.status(400).json({ success: false, message: "No file uploaded" });
  }
  res.status(200).json({
    success: true,
    filePath: req.file.path,
    message: "Resume uploaded successfully",
  });
});

module.exports = router;
