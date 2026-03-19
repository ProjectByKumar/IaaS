const express = require("express");
const router = express.Router();
const nodemailer = require("nodemailer");

let otpStore = {};  // { email: { otp, expires } }

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// SEND OTP
router.post("/send", async (req, res) => {
  const { email } = req.body;
  const otp = Math.floor(100000 + Math.random() * 900000);

  otpStore[email] = {
    otp,
    expires: Date.now() + 10 * 60 * 1000,
  };

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: "Your OTP Code",
    text: `Your OTP is ${otp}`,
  });

  res.json({ success: true, message: "OTP sent successfully" });
});

// VERIFY OTP
router.post("/verify", (req, res) => {
  const { email, otp } = req.body;

  if (
    !otpStore[email] ||
    otpStore[email].otp != otp ||
    otpStore[email].expires < Date.now()
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid or expired OTP",
    });
  }

  res.json({ success: true, message: "OTP verified" });
});

module.exports = router;
