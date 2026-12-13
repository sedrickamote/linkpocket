const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { use } = require('react');

const router = express.Router();
const minPassword = 8;
const maxPassowrd = 72; // in bcrypt max input is 72 UTF-8 bytes
const max_failed_attempts = 5;
const lock_dur_ms = 5 * 60 * 1000; // 5 mnts
const DUMMY_HASH = bcrypt.hashSync('dummy-timing-protection', 10); // timing attack protection

function toString(value) { // safety holder for value
    return typeof value === 'string' ? value : '';
}

function regenerateSession(req, userId) { //generate new session id after login
    return new Promise((resolve, reject) => {
        req.session.regenerate((err) => {
            if (err)
                return reject(err);
            req.session.userId = userId;

            resolve();
        })
    })
}

router.post('/register', async (req, res) => { // POST /api/auth/register (FR-01)

    try {
        const userId = req.session.userId;
        const body = req.body || {}; // fallback if the request has not contain body

        const full_name = toString(body.full_name).trim();
        const email = toString(body.email).trim().toLowerCase();
        const password = toString(body.password);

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

        if (password.length < minPassword) {
            return res.status(400).json({ error: "Password must be at least 8 characters long" });
        }

        // adding bytes limit
        if (Buffer.byteLength(password, 'utf-8') > maxPassowrd) {
            return res.status().json({
                error: `password cannot exceed ${maxPassowrd} character`
            })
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
        if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({
                error: 'Email already registered'
            })
        }
        console.error('Register error:', err);
        return res.status(500).json({ error: "Internal server error" });
    }
});

router.post('/login', async (req, res) => { // POST /api/auth/login (FR-02)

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
            await bcrypt.compare(password.slice(0, maxPassowrd), DUMMY_HASH);
            return res.status(401).json({ error: "Invalid user credentials" });
        }

        // Check if the account is locked
        if (user.locked_until && user.locked_until > Date.now()) {
            const minutesLeft = Math.ceil((user.locked_until - Date.now()) / 60000);
            return res.status(429).json({ error: ` Account is locked. Try again in ${minutesLeft} minute(s).` });
        }

        // if lock expired reset the counter
        let currentFailedAttempts = user.failedAttempts || 0;
        if (user.lockedUntil && user.lockedUntil <= Date.now()) {
            db.prepare('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?')
                .run(user.id)
            currentFailedAttempts = 0;
        }

        const passwordMatch = Buffer.byteLength(password, 'utf-8') <= maxPassowrd && (await bcrypt.compare(password, user.password_hash));

        if (!passwordMatch) {
            // Increment failed attempts
            const failedAttempts = currentFailedAttempts + 1;

            if (failedAttempts >= max_failed_attempts) {
                const lockedUntil = Date.now() + lock_dur_ms; // 5 minutes 
                db.prepare(
                    'UPDATE users SET failed_attempts = ?, lock_until = ? WHERE id = ?'
                ).run(failedAttempts, lockedUntil, user.id); // updating the value in order
                return res.status(429).json({ error: 'Too many failed attempts' });
            }

            db.prepare('UPDATE users SET failed_attempts = ? WHERE id = ?')
                .run(failedAttempts, user.id);
            return res.status(401).json({ error: "Invalid user credentials" })
        } // end of passwordMatch

        // success reset and login
        db.prepare(`UPDATE users SET failed_attempts = 0, lock_until = NULL WHERE id = ?`).run(user.id);

        await regenerateSession(req, user.id);

        return res.json({
            message: 'login successfully',
            user: { id: user.id, full_name: user.full_name, email: user.email }
        })

    }//  -----------------------------------------------------------
    catch (e) {
        console.error('Login error', e);
        return res.status(500).json({ error: 'Faild to log in.' })
    }
});

router.post('/logout', (req, res) => { // POST /api/auth/logout (FR-02)


    req.session.destroy((err) => {
        if (err)
            console.error('Logout error', err);
            return res.status(500).json({ error: 'Failed to logout' })
    })

    res.clearCookie('connect.sid'); // connect to express session id

    return res.json({ message: 'Logout successfully' })

});

router.get('/me', requireAuth, (req, res) => { // GET /api/auth/me (Current logged-in user)

    const user = db
        .prepare('SELECT id, full_name, email, created_at FROM users WHERE id = ?')
        .get(req.session.userId)

    if (!user) {
        return res.status(404).json({ error: 'User not found' })
    }

    return res.json({ user });

});

router.put('/profile', requireAuth, async (req, res) => { // PUT /api/auth/profile - only password can be edited, name and email are permanent
    try {
        const userId = req.session.userId;
        const body = req.body || {};
        const currentPass = toString(body.currentPass);
        const newPass = toString(body.newPass);

        const user = db
            .prepare('SELECT id, password_hash FROM users WHERE id = ?')
            .get(userId);


        if(!currentPass || !newPass){
            return res.status(400).json({ error: 'Current password and new password are required' })
        }

        if (!user) {
            return res.status(404).json({ error: 'User not found' })
        }

        if (newPass.length < minPassword) {
            return res.status(400).json({ error: `Password must be at least ${minPassword} characters.` })
        }

        if (Buffer.byteLength(newPass, 'utf8') > maxPassword) {
            return res.status(400).json({ error: `Password cannot exceed ${maxPassword} characters.` })
        }

        const valid = Buffer.byteLength(currentPass, 'utf8') <= maxPassword && await bcrypt.compare(currentPass, user.password_hash);
        if (!valid) {
            return res.status(401).json({ error: 'Current Password is incorrect' })
        }

        
        const nextPassHash = await bcrypt.hash(newPass, 10);
        
        db.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
        .run(nextPassHash, userId);
        
        await regenerateSession(req, userId);
        // generate new session id after password change to prevent session fixation attacks
        // must place before the response to ensure the session is regenerated before sending the response
        return res.json({ message: 'Password update successfully!' })

    } catch (e) {
        console.error('update password error', e) // the message first for ease to read
        return res.status(500).json({ error: 'Failed to update password' })
    }
});

router.delete('/account', requireAuth, async (req, res) => { // DELETE /api/auth/account (Section 6.3)
    try {
        const userId = req.session.userId;
        const body = req.body || {};
        const password = toString(body.password);

        if (!password) {
            return res.status(400).json({
                error: 'Password required to delete account'
            })
        }

        if(!password){
          return res.status(400).json({error:'Password is required to delete account'})
        }

        const user = db
            .prepare('SELECT id, password_hash FROM users WHERE id = ?')
            .get(userId)

        if (!user) {
            return res.status(404).json({
                error: 'user not found!'
            })
        }

        const valid = Buffer.byteLength(password, 'utf8') <= maxPassword && (await bcrypt.compare(password, user.password_hash));
        if (!valid) {
            return res.status(401).json({
                error: 'Password is incorrect'
            })
        }

        db.prepare('DELETE FROM users WHERE id = ?').run(userId);

        req.destroy.session(() =>{
          if(err){
            console.error('Failed to destroy session after account deletion', err)
          }
          
          res.clearCookie('connect.sid'); // clear the session cookie after account deletion
          return res.json({ message: 'Account deleted successfully' })
          
        })

    } catch (e) {
        console.error('faild to delete account', e)
        return res.status(500).json({
            error: 'failed to delete account'
        })
    }

});
