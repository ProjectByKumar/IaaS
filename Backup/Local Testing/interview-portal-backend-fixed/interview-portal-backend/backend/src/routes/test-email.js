require('dotenv').config({ path: '../.env' }); // Adjust path relative to routes/
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com', // Default to gmail if not set
  port: process.env.EMAIL_PORT || 587,              // Default to 587 if not set
  auth: {
    user: process.env.EMAIL_USER,                   // Use environment variable
    pass: process.env.EMAIL_PASS                    // Use environment variable
  }
});

transporter.sendMail({
  from: process.env.EMAIL_USER,
  to: process.env.EMAIL_USER,
  subject: 'Test Email',
  text: 'This is a test email.'
}, (err, info) => {
  if (err) console.error('SMTP Error:', err);
  else console.log('Email sent:', info.response);
});