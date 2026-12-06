const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => { // POST /api/auth/register (FR-01)

    try {
        const full_name = (req.body.full_name || '').trim();
        const email = (req.body.email || '').trim().toLowerCase();
        const password = (req.body.password || '').trim();

        // ---------------- all the Input validation -----------------
        if (!full_name || !email || !password) {
            return res.status(400).json({ error: "Full name, email, and password are required" });
        }

        if (/\d/.test(full_name) || full_name.length < 3) {
            return res.status(400).json({ error: "Full name must be at least 3 characters long and cannot contain numbers" });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ error: "Invalid email format" });
        }

        if (password.length < 8) {
            return res.status(400).json({ error: "Password must be at least 8 characters long" });
        }

        const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
        if (existingUser) {
            return res.status(400).json({ error: "Email is already registered" });
        }
        // -----------------------------------------------------------

        const password_hash = await bcrypt.hash(password, 10);
        const result = db

            .prepare('INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)')
            .run(full_name, email, password_hash);
        // create a session for the user and store the user id in the session
        req.session.userId = result.lastInsertRowid;

        return res.status(201).json({
            message: "User registered successfully",
            user: { id: result.lastInsertRowid, full_name, email }
        });

    } catch (err) {
        console.error('Register error:', err);
        return res.status(500).json({ error: "Internal server error" });
    }
});

router.post('/login', async (req, res) => {

    try {
        const email = (req.body.email || '').trim().toLowerCase();
        const password = req.body.password || '';
        // ---------------- all the Input validation -----------------
        if (!email || !password) {
            return res.status(400).json({ error: "Email and password are required" });
        }

        const user = db
            .prepare('SELECT id, full_name, email, password_hash, failed_attempts, locked_until FROM users WHERE email = ?')
            .get(email); // finding user by email

        if (!user) {
            return res.status(401).json({ error: "Invalid user credentials" });
        }

        // Check if the account is locked
        if (user.locked_until && user.locked_until > Date.now()) {
            const minutesLeft = Math.ceil((user.locked_until - Date.now()) / 60000);
            return res.status(429).json({ error: ` Account is locked. Try again in ${minutesLeft} minute(s).` });
        }

        // if lock expired reset the counter
        if (user.lockedUntil && user.lockedUntil <= Date.now()) {
            noViolation // find this variable to know the value
            user.failedAttempts = 0
        }

        const passwordMatch = await bcrypt.compare(password, user.password_hash);

        if (!passwordMatch) {
            // Increment failed attempts
            const failedAttempts = (user.failed_attempts || 0) + 1;

            if (failedAttempts >= 5) {
                const lockedUntil = Date.now() + 5 * 60 * 1000; // 5 minutes formula
                db.prepare(
                    'UPDATE users SET failed_attempts = ?, lock_until = ? WHERE id = ?'
                ).run(failedAttempts, lockedUntil, user.id); // updating the value in order
                return res.status(429).json({ error: 'Max of 5 attempts only' });
            }

            db.prepare('UPDATE users SET failed_attempts = ? WHERE id = ?')
                .run(failedAttempts, user.id);
            return res.status(401).json({ error: "Invalid user credentials" })
        } // end of passwordMatch

        // success reset and login
        const noViolation = db.prepare(`UPDATE users SET failed_attempts = 0, lock_until = NULL WHERE id = ?`).run(user.id);
        req.session.userId = user.id

    }//  -----------------------------------------------------------
    catch (e) {
        console.error('Login error', e);
        return res.status(500).json({ error: 'Faild to log in.' })
    }

});