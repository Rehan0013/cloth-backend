const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendMail({ to, subject, html }) {
  const from = process.env.FROM_EMAIL || 'Support <no-reply@example.com>';
  const info = await transporter.sendMail({ from, to, subject, html });
  return info;
}

function otpTemplate(code) {
  return `
    <div style="font-family:Arial,Helvetica,sans-serif">
      <h2>Your OTP Code</h2>
      <p>Use the following code to verify your email. It expires in 10 minutes.</p>
      <div style="font-size:24px;font-weight:bold;letter-spacing:3px">${code}</div>
    </div>`;
}

module.exports = { sendMail, otpTemplate };
