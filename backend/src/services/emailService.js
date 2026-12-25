const nodemailer = require('nodemailer');

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  return nodemailer.createTransport({
    host,
    port,
    secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true' || port === 465,
    auth: { user, pass },
  });
}

async function sendPasswordResetEmail({ to, resetUrl }) {
  const transporter = getTransporter();
  if (!transporter) return { sent: false, reason: 'smtp_not_configured' };

  const from = process.env.MAIL_FROM || process.env.SMTP_USER;
  await transporter.sendMail({
    from,
    to,
    subject: 'Reset your AgriProfit AI password',
    text: `You requested a password reset for AgriProfit AI.\n\nReset your password using this link (valid for 30 minutes):\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>You requested a password reset for <strong>AgriProfit AI</strong>.</p>
<p><a href="${resetUrl}">Reset your password</a> (valid for 30 minutes)</p>
<p>If the button does not work, copy this link:<br/><code>${resetUrl}</code></p>
<p>If you did not request this, you can ignore this email.</p>`,
  });
  return { sent: true };
}

module.exports = { sendPasswordResetEmail, getTransporter };
