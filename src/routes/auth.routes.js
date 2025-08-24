const express = require('express');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const User = require('../models/User.model');
const Otp = require('../models/Otp.model');
const { sendMail, otpTemplate } = require('../utils/email');

const router = express.Router();

/**
 * POST /api/auth/register
 * - Sends OTP to email and creates/updates a pending user
 */
router.post(
  '/register',
  body('name').optional().isString().trim(),
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { name, email, password } = req.body;

      let user = await User.findOne({ email });
      if (!user) {
        user = new User({ name, email, password, role: 'user', isVerified: false });
      } else {
        user.name = name ?? user.name;
        user.password = password; // will re-hash in pre-save
      }
      await user.save();

      const code = (Math.floor(100000 + Math.random() * 900000)).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await Otp.create({ email, code, expiresAt });

      await sendMail({ to: email, subject: 'Your OTP Code', html: otpTemplate(code) });

      res.json({ message: 'OTP sent to email' });
    } catch (e) { next(e); }
  }
);

/**
 * POST /api/auth/verify-otp
 * - Verifies OTP, marks user verified
 */
router.post(
  '/verify-otp',
  body('email').isEmail(),
  body('code').isLength({ min: 6, max: 6 }),
  async (req, res, next) => {
    try {
      const { email, code } = req.body;

      const record = await Otp.findOne({ email, code, used: false });
      if (!record) return res.status(400).json({ message: 'Invalid OTP' });
      if (record.expiresAt < new Date()) return res.status(400).json({ message: 'OTP expired' });

      await Otp.updateMany({ email }, { $set: { used: true } });

      const user = await User.findOneAndUpdate({ email }, { isVerified: true }, { new: true });
      if (!user) return res.status(404).json({ message: 'User not found' });

      res.json({ message: 'Email verified successfully' });
    } catch (e) { next(e); }
  }
);

/**
 * POST /api/auth/login
 * - Single endpoint for user and admin
 * - Admin is either (a) stored admin user, or (b) matches ADMIN_EMAIL/ADMIN_PASSWORD env
 */
router.post(
  '/login',
  body('email').isEmail(),
  body('password').isString(),
  async (req, res, next) => {
    try {
      const { email, password } = req.body;

      // Option A: admin via env creds
      if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
        const token = jwt.sign({ sub: 'env-admin', email, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '7d' });
        return res.json({ token, role: 'admin' });
      }

      // Option B: user/admin from DB
      const user = await User.findOne({ email });
      if (!user) return res.status(400).json({ message: 'Invalid credentials' });

      const ok = await user.comparePassword(password);
      if (!ok) return res.status(400).json({ message: 'Invalid credentials' });
      if (!user.isVerified) return res.status(403).json({ message: 'Email not verified' });

      const token = jwt.sign({ sub: user._id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, role: user.role });
    } catch (e) { next(e); }
  }
);

module.exports = router;
