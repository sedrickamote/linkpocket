// src/routes/auth.routes.js
const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const minPassword = 8;
const maxPassword = 72; // bcrypt max input is 72 UTF-8 bytes
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 5 * 60 * 1000; // 5 minutes
const DUMMY_HASH = bcrypt.hashSync('dummy-timing-protection', 10);

function toString(value) {
  return typeof value === 'string' ? value : '';
}

function regenerateSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = userId;
      resolve();
    });
  });
}

// POST /api/auth/register (FR-01)
router.post('/register', async (req, res) => {
  try {
    const body = req.body || {};
    const full_name = toString(body.full_name).trim();
    const email = toString(body.email).trim().toLowerCase();
    const password = toString(body.password);

    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'Full name, email, and password are required.' });
    }
    if (/\d/.test(full_name) || full_name.length < 3) {
      return res.status(400).json({
        error: 'Full name must be at least 3 characters long and cannot contain numbers.'
      });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Invalid email format.' });
    }
    if (password.length < minPassword) {
      return res.status(400).json({
        error: `Password must be at least ${minPassword} characters long.`
      });
    }
    if (Buffer.byteLength(password, 'utf8') > maxPassword) {
      return res.status(400).json({
        error: `Password cannot exceed ${maxPassword} characters.`
      });
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const result = db
      .prepare('INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)')
      .run(full_name, email, password_hash);

    await regenerateSession(req, result.lastInsertRowid);

    return res.status(201).json({
      message: 'User registered successfully.',
      user: { id: result.lastInsertRowid, full_name, email }
    });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Email is already registered.' });
    }
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST /api/auth/login (FR-02)
router.post('/login', async (req, res) => {
  try {
    const body = req.body || {};
    const email = toString(body.email).trim().toLowerCase();
    const password = toString(body.password);

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db
      .prepare(
        'SELECT id, full_name, email, password_hash, failed_attempts, locked_until FROM users WHERE email = ?'
      )
      .get(email);

    if (!user) {
      await bcrypt.compare(password.slice(0, maxPassword), DUMMY_HASH);
      return res.status(401).json({ error: 'Invalid user credentials.' });
    }

    if (user.locked_until && user.locked_until > Date.now()) {
      const minutesLeft = Math.ceil((user.locked_until - Date.now()) / 60000);
      return res.status(429).json({
        error: `Account is locked. Try again in ${minutesLeft} minute(s).`
      });
    }

    let currentFailedAttempts = user.failed_attempts || 0;
    if (user.locked_until && user.locked_until <= Date.now()) {
      db.prepare('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?')
        .run(user.id);
      currentFailedAttempts = 0;
    }

    const passwordMatch =
      Buffer.byteLength(password, 'utf8') <= maxPassword &&
      (await bcrypt.compare(password, user.password_hash));

    if (!passwordMatch) {
      const failedAttempts = currentFailedAttempts + 1;

      if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
        const lockedUntil = Date.now() + LOCK_DURATION_MS;
        db.prepare(
          'UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?'
        ).run(failedAttempts, lockedUntil, user.id);
        return res.status(429).json({
          error: 'Too many failed attempts. Account locked for 5 minutes.'
        });
      }

      db.prepare('UPDATE users SET failed_attempts = ? WHERE id = ?')
        .run(failedAttempts, user.id);
      return res.status(401).json({ error: 'Invalid user credentials.' });
    }

    db.prepare('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?')
      .run(user.id);

    await regenerateSession(req, user.id);

    return res.json({
      message: 'Login successful.',
      user: { id: user.id, full_name: user.full_name, email: user.email }
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Failed to log in.' });
  }
});

// POST /api/auth/logout (FR-02)
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({ error: 'Failed to log out.' });
    }
    res.clearCookie('connect.sid');
    return res.json({ message: 'Logged out successfully.' });
  });
});

// GET /api/auth/me (Current logged-in user)
router.get('/me', requireAuth, (req, res) => {
  try {
    const user = db
      .prepare('SELECT id, full_name, email, created_at FROM users WHERE id = ?')
      .get(req.session.userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    return res.json({ user });
  } catch (err) {
    console.error('Get current user error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// PUT /api/auth/profile (Section 6.3 — password update; full_name and email are permanent)
router.put('/profile', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const body = req.body || {};
    const currentPass = toString(body.currentPass);
    const newPass = toString(body.newPass);

    if (!currentPass || !newPass) {
      return res.status(400).json({
        error: 'Current password and new password are required.'
      });
    }
    if (newPass.length < minPassword) {
      return res.status(400).json({
        error: `Password must be at least ${minPassword} characters.`
      });
    }
    if (Buffer.byteLength(newPass, 'utf8') > maxPassword) {
      return res.status(400).json({
        error: `Password cannot exceed ${maxPassword} characters.`
      });
    }

    const user = db
      .prepare('SELECT id, password_hash FROM users WHERE id = ?')
      .get(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const valid =
      Buffer.byteLength(currentPass, 'utf8') <= maxPassword &&
      (await bcrypt.compare(currentPass, user.password_hash));

    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const nextPassHash = await bcrypt.hash(newPass, 10);

    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
      .run(nextPassHash, userId);

    await regenerateSession(req, userId);

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Update password error:', err);
    return res.status(500).json({ error: 'Failed to update password.' });
  }
});

// DELETE /api/auth/account (Section 6.3)
router.delete('/account', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const body = req.body || {};
    const password = toString(body.password);

    if (!password) {
      return res.status(400).json({ error: 'Password is required to delete account.' });
    }

    const user = db
      .prepare('SELECT id, password_hash FROM users WHERE id = ?')
      .get(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const valid =
      Buffer.byteLength(password, 'utf8') <= maxPassword &&
      (await bcrypt.compare(password, user.password_hash));

    if (!valid) {
      return res.status(401).json({ error: 'Incorrect password.' });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(userId);

    req.session.destroy((err) => {
      if (err) {
        console.error('Session destroy error after account deletion:', err);
      }
      res.clearCookie('connect.sid');
      return res.json({ message: 'Account deleted successfully.' });
    });
  } catch (err) {
    console.error('Delete account error:', err);
    return res.status(500).json({ error: 'Failed to delete account.' });
  }
});

module.exports = router;
