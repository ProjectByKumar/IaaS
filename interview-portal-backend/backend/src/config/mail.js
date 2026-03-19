import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

export const sendOTP = async (email, otp) => {
  return transporter.sendMail({
    from: `"Upgrade Solutions" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Your OTP for Registration",
    html: `
      <h2>Your OTP Code</h2>
      <p style="font-size:20px; font-weight:bold;">${otp}</p>
      <p>Valid for 10 minutes.</p>
    `
  });
};
