const User = require("../models/user");
const { sendOTP } = require("../config/mail");
const bcrypt = require("bcryptjs");

let otpStore = {}; // { email: { otp, expires } }

export const sendOtpController = async (req, res) => {
  try {
    const { email } = req.body;

    const otp = Math.floor(100000 + Math.random() * 900000);

    otpStore[email] = {
      otp,
      expires: Date.now() + 10 * 60 * 1000
    };

    await sendOTP(email, otp);

    res.json({ message: "OTP sent to email" });
  } catch (e) {
    console.log(e);
    res.status(500).json({ error: "Failed to send OTP" });
  }
};

export const verifyOtpController = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (
      !otpStore[email] ||
      otpStore[email].otp != otp ||
      otpStore[email].expires < Date.now()
    ) {
      return res.status(400).json({ error: "Invalid or expired OTP" });
    }

    res.json({ message: "OTP verified" });
  } catch (e) {
    res.status(500).json({ error: "OTP verification failed" });
  }
};

export const registerController = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      password,
      role,
      state,
      city,
      experience,
      domain,
      keywords
    } = req.body;

    const hash = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      firstName,
      lastName,
      email,
      phone,
      password: hash,
      role,
      state,
      city,
      experience,
      domain,
      keywords,
      resume: req.file ? req.file.filename : null
    });

    res.json({ message: "Account created successfully" });
  } catch (e) {
    res.status(500).json({ error: "User registration failed" });
  }
};
