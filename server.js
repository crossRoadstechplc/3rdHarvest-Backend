import express from 'express';
import nodemailer from 'nodemailer';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import cors from 'cors';
import crypto from 'crypto';
import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

import fs from 'fs/promises';
import path from 'path';

const VERIFIED_FILE = path.resolve('./verified_emails.json');

async function loadVerifiedEmails() {
  try {
    const data = await fs.readFile(VERIFIED_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function saveVerifiedEmails(arr) {
  await fs.writeFile(VERIFIED_FILE, JSON.stringify(arr, null, 2));
}

// Middleware
app.use(express.json());
// allow all origins for now
app.use(cors({
  origin: true,
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { ok: false, error: 'Too many requests' }
});

const adminLoginLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // 5 attempts per minute per IP
  message: { ok: false, error: 'Too many login attempts' }
});

app.use('/api/auth/', limiter);

// In-memory OTP store (can be swapped for Redis later)
const otpStore = new Map();

// Zod schemas
const emailSchema = z.string().email();
const requestCodeSchema = z.object({
  email: emailSchema
});
const verifyCodeSchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/)
});

// Admin middleware
function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
    req.admin = decoded; // optional: attach to req
    next();
  } catch (error) {
    res.status(401).json({ ok: false, error: 'Unauthorized' });
  }
}

// Helper functions
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function hashCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

function sendOTP(email, otp) {
  // nodemailer exports createTransport (not createTransporter)
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: process.env.SMTP_PORT == 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  const mailOptions = {
    from: process.env.FROM_EMAIL,
    to: email,
    name: '3rd Harvest',
    subject: 'Your 3rd Harvest OTP code',
    text: `Your email was used to access the 3rd Harvest website. Your OTP code is: ${otp}. It expires in 10 minutes.`,
    html: `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111; padding: 24px;">
        <h2 style="margin-top: 0;">Your 3rd Harvest Sign‑In Code</h2>
        <p>Use the code below to complete your sign‑in. It expires in <strong>10 minutes</strong>.</p>
        <div style="margin: 24px 0; padding: 16px; background: #f5f7ff; border-radius: 12px; display: inline-block;">
          <span style="font-size: 28px; letter-spacing: 2px; font-weight: 700; color: #1f3a93;">${otp}</span>
        </div>
        <p style="margin-top: 0;">If you didn’t request this code, you can safely ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
        <p style="font-size: 13px; color: #666;">This message was sent by 3rd Harvest. Need help? Reply to this email.</p>
      </div>
    `
  };

  return transporter.sendMail(mailOptions);
}

// Routes
app.post('/api/auth/request-code', async (req, res) => {
  try {
    const { email } = requestCodeSchema.parse(req.body);

    const otp = generateOTP();
    const codeHash = hashCode(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    const createdAt = new Date();

    otpStore.set(email, {
      codeHash,
      expiresAt,
      attempts: 0,
      createdAt
    });

    try {
      await sendOTP(email, otp);
      if (process.env.NODE_ENV !== 'production') {
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Failed to send email:', error);
      otpStore.delete(email);
      res.status(500).json({ ok: false, error: 'Failed to send email' });
    }
  } catch (error) {
    res.status(400).json({ ok: false, error: error.errors || 'Invalid input' });
  }
});

app.post('/api/auth/verify-code', async (req, res) => {
  try {
    const { email, code } = verifyCodeSchema.parse(req.body);

    const record = otpStore.get(email);
    if (!record) {
      return res.status(400).json({ ok: false, error: 'No OTP requested' });
    }

    if (record.expiresAt < new Date()) {
      otpStore.delete(email);
      return res.status(400).json({ ok: false, error: 'OTP expired' });
    }

    if (record.attempts >= 8) {
      otpStore.delete(email);
      return res.status(400).json({ ok: false, error: 'Too many attempts' });
    }

    const codeHash = hashCode(code);
    if (codeHash !== record.codeHash) {
      record.attempts++;
      return res.status(400).json({ ok: false, error: 'Invalid code' });
    }

    otpStore.delete(email);

    // persist verified email
    try {
      const verified = await loadVerifiedEmails();
      if (!verified.includes(email)) {
        verified.push(email);
        await saveVerifiedEmails(verified);
      }
    } catch (err) {
      console.error('could not save verified email', err);
      // proceed anyway
    }

    const token = jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: '2h' });
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours

    res.json({ ok: true, token, expiresAt: expiresAt.toISOString() });
  } catch (error) {
    res.status(400).json({ ok: false, error: error.errors || 'Invalid input' });
  }
});

app.get('/api/auth/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ ok: false });
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ ok: true, email: decoded.email, exp: decoded.exp });
  } catch (error) {
    res.status(401).json({ ok: false });
  }
});

// return list of verified emails (protected)
app.get('/api/auth/verified-emails', requireAdmin, async (req, res) => {
  try {
    const emails = await loadVerifiedEmails();
    res.json({ ok: true, emails });
  } catch (err) {
    console.error('error reading verified emails', err);
    res.status(500).json({ ok: false, error: 'Failed to read emails' });
  }
});

// Admin routes
app.post('/api/admin/login', adminLoginLimiter, (req, res) => {
  const { password } = req.body;
  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ ok: false, error: 'Invalid credentials' });
  }

  const ttlSeconds = parseInt(process.env.ADMIN_TOKEN_TTL_SECONDS) || 7200;
  const expiresAt = Date.now() + (ttlSeconds * 1000);

  const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: ttlSeconds });

  res.json({ ok: true, token, expiresAt });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});