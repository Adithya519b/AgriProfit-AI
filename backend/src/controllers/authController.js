const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { generateResetToken, hashResetToken } = require('../utils/passwordReset');
const { sendPasswordResetEmail } = require('../services/emailService');

function signToken(user) {
  if (!env.jwtSecret) {
    const err = new Error('JWT_SECRET is not configured on the server.');
    err.status = 500;
    throw err;
  }
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const user = await User.create({ name, email, password, phone: phone || '' });
    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const ok = await user.comparePassword(password);
    if (!ok) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

async function profile(req, res) {
  return res.json({
    success: true,
    user: req.user.toSafeObject(),
  });
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const genericMessage = 'If an account exists for this email, a password reset link has been sent.';
    const user = await User.findOne({ email }).select('+passwordResetTokenHash +passwordResetExpires');

    if (!user) {
      return res.json({ success: true, message: genericMessage });
    }

    const { rawToken, tokenHash, expiresAt } = generateResetToken();
    user.passwordResetTokenHash = tokenHash;
    user.passwordResetExpires = expiresAt;
    await user.save();

    const resetUrl = `${env.clientUrl.replace(/\/$/, '')}/reset-password?token=${rawToken}`;
    const response = { success: true, message: genericMessage, expiresInMinutes: 30 };

    try {
      const mailResult = await sendPasswordResetEmail({ to: user.email, resetUrl });
      response.emailSent = mailResult.sent;
      if (!mailResult.sent && env.nodeEnv !== 'production') {
        response.devResetToken = rawToken;
        response.devResetUrl = resetUrl;
        response.message = 'If an account exists for this email, a password reset link has been generated (email not configured).';
      }
    } catch (error) {
      console.error('Password reset email failed:', error.message);
      response.emailSent = false;
      if (env.nodeEnv !== 'production') {
        response.devResetToken = rawToken;
        response.devResetUrl = resetUrl;
        response.message = 'If an account exists for this email, a password reset link has been generated (email send failed).';
      }
    }

    return res.json(response);
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    const tokenHash = hashResetToken(token);

    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpires +password');

    if (!user) {
      return res.status(400).json({ success: false, message: 'Reset link is invalid or has expired. Please request a new one.' });
    }

    user.password = password;
    user.passwordResetTokenHash = '';
    user.passwordResetExpires = null;
    await user.save();

    return res.json({ success: true, message: 'Password reset successful. You can now log in with your new password.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, profile, forgotPassword, resetPassword };
