Debugging & Securing **`src/routes/auth.routes.js`** works best by walking through each section of the file—understanding **what broke**, **why it is a bug or security risk**, and **how to fix it manually**—followed by the complete reference code in the same format as `GUIDE.md`.

---

### Summary Checklist of Fixes to Apply Manually

Use this checklist as you edit `src/routes/auth.routes.js` from top to bottom:

| # | Location | Type | Issue Found | Fix to Apply |
| - | -------- | ---- | ----------- | ------------ |
| **1** | Top of file | Security / Crash | `req.body` can be `undefined` or contain non-strings (numbers/arrays); no max password length (`bcrypt` truncates at 72 bytes); no session regeneration helper | Add `maxPassword = 72`, `DUMMY_HASH`, `toString()` helper, and `regenerateSession()` helper |
| **2** | `POST /register` | Security / Bug | `.trim()` modifies user's password; `req.session.userId` set without regenerating session (Session Fixation); race condition on duplicate email throws `500` | Do not trim `password`, enforce `<= 72` bytes, call `regenerateSession()`, and catch `SQLITE_CONSTRAINT_UNIQUE` |
| **3** | `POST /login` | Critical Bugs & Security | Early return leaks email timing; `user.lockedUntil` / `user.failedAttempts` wrong case + `noViolation` `ReferenceError`; SQL uses `lock_until` instead of `locked_until` (crashes & bypasses lockout); **missing `return res.json(...)` causes login to hang forever** | Compare against `DUMMY_HASH` when user missing, fix snake_case & `locked_until`, reset expired locks in DB, regenerate session, and return JSON response |
| **4** | `POST /logout` | Async Bug | `res.clearCookie()` and `res.json()` run **outside** `req.session.destroy()` callback | Move `res.clearCookie()` and `return res.json()` **inside** the `destroy` callback |
| **5** | `PUT /profile` | Crash & Security | Missing `currentPass` / `newPass` crashes on `.length` and `bcrypt.compare`; message says `6` instead of `8` chars; session not regenerated after password change | Validate both inputs first, fix error message to use `minPassword`, enforce `<= 72` bytes, and regenerate session |
| **6** | `DELETE /account` | Critical Crash | `req.destroy.session(...)` is backwards (`req.destroy` is `undefined`), crashing after deleting the user; `req.body` may be `undefined` on `DELETE` | Safely read `(req.body \|\| {}).password` and change `req.destroy.session` to `req.session.destroy` |
| **7** | Bottom of file | Critical Crash | `router` is never exported (`require('./src/routes/auth.routes')` returns `{}`) | Add `module.exports = router;` at the bottom |

---

### Step 1: Top-of-File Helpers & Security Constants

Prevent type-confusion crashes (`TypeError: req.body.email.trim is not a function`), `bcrypt` 72-byte truncation / CPU Denial-of-Service, timing attacks, and Session Fixation before defining your routes.

* **Why these helpers matter:**
  * **`toString(val)`**: If a client sends `{ "email": 123 }` or an empty body where `req.body` is `undefined`, calling `.trim()` crashes the route. Checking `typeof val === 'string'` safely handles bad payloads.
  * **`maxPassword = 72`**: `bcrypt` silently ignores every byte after **72 UTF-8 bytes**, and hashing a multi-megabyte string blocks Node's event loop. Checking `Buffer.byteLength(password, 'utf8') <= 72` fixes both.
  * **`DUMMY_HASH`**: Generated once at startup so `/login` still runs `bcrypt.compare` even when an email does not exist, preventing attackers from measuring response time (~1ms vs ~100ms) to discover registered emails.
  * **`regenerateSession(req, userId)`**: Calling `req.session.regenerate()` creates a brand-new session ID on login/register/password-change so a pre-login cookie planted by an attacker cannot be hijacked (**Session Fixation**).

#### Changes to Make (Lines 6–8)

```javascript
// ❌ BEFORE
const router = express.Router();
const minPassword = 8;
```

```javascript
// ✅ AFTER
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
```

---

### Step 2: Fix `POST /api/auth/register` (FR-01)

* **What was wrong:**
  1. `const password = (req.body.password || '').trim();` stripped spaces from the password during registration, while `/login` did **not** call `.trim()`. A user whose password started or ended with a space could register, then never log in.
  2. No upper bound on password byte length (`> 72` bytes).
  3. `req.session.userId = result.lastInsertRowid;` reused any pre-existing session ID instead of regenerating it.
  4. Two simultaneous requests with the same email could both pass the `SELECT` check while `await bcrypt.hash(...)` ran, causing SQLite's `UNIQUE` constraint to throw an unhandled `500` error.

#### Changes to Make

```javascript
// ❌ BEFORE
const full_name = (req.body.full_name || '').trim();
const email = (req.body.email || '').trim().toLowerCase();
const password = (req.body.password || '').trim();
// ...
if (password.length < minPassword) {
  return res.status(400).json({ error: "Password must be at least 8 characters long" });
}
// ...
req.session.userId = result.lastInsertRowid;
// ...
} catch (err) {
  console.error('Register error:', err);
  return res.status(500).json({ error: "Internal server error" });
}
```

```javascript
// ✅ AFTER
const body = req.body || {};
const full_name = toString(body.full_name).trim();
const email = toString(body.email).trim().toLowerCase();
const password = toString(body.password); // Never trim passwords
// ...
if (password.length < minPassword) {
  return res.status(400).json({ error: `Password must be at least ${minPassword} characters long.` });
}
if (Buffer.byteLength(password, 'utf8') > maxPassword) {
  return res.status(400).json({ error: `Password cannot exceed ${maxPassword} characters.` });
}
// ...
await regenerateSession(req, result.lastInsertRowid);
// ...
} catch (err) {
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ error: 'Email is already registered.' });
  }
  console.error('Register error:', err);
  return res.status(500).json({ error: 'Internal server error.' });
}
```

---

### Step 3: Fix `POST /api/auth/login` (FR-02)

* **What was wrong (4 separate bugs + 2 security holes):**
  1. **Timing Enumeration**: Returning immediately on `if (!user)` skipped `bcrypt.compare`, making non-existent emails respond ~100x faster than real emails.
  2. **CamelCase vs Snake_Case + `ReferenceError`**: SQLite returned `user.locked_until` and `user.failed_attempts`, so `if (user.lockedUntil ...)` never executed. Inside it, `noViolation` was referenced before `const noViolation` was declared later in the same `try` block (`ReferenceError`), and `user.failedAttempts = 0` did not update `user.failed_attempts` or the database (meaning once a 5-minute lock expired, 1 wrong password would immediately re-lock the user instead of giving 5 fresh attempts).
  3. **Wrong Column Name (`lock_until` vs `locked_until`)**: Both `UPDATE` queries wrote to `lock_until`, which **does not exist** in `src/config/db.js` (`locked_until`). Every 5th failed attempt crashed with a `500` SQL error, **`locked_until` was never saved**, and attackers could brute-force passwords infinitely! Every valid login also crashed with `500` on line 108!
  4. **Missing Response**: After `req.session.userId = user.id`, there was no `return res.json(...)`, so even if the SQL error were fixed, a valid login would hang forever.

#### Changes to Make

```javascript
// ❌ BEFORE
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
  const failedAttempts = (user.failed_attempts || 0) + 1;

  if (failedAttempts >= 5) {
    const lockedUntil = Date.now() + 5 * 60 * 1000;
    db.prepare(
      'UPDATE users SET failed_attempts = ?, lock_until = ? WHERE id = ?'
    ).run(failedAttempts, lockedUntil, user.id);
    return res.status(429).json({ error: 'Max of 5 attempts only' });
  }

  db.prepare('UPDATE users SET failed_attempts = ? WHERE id = ?')
    .run(failedAttempts, user.id);
  return res.status(401).json({ error: "Invalid user credentials" })
}

// success reset and login
const noViolation = db.prepare(`UPDATE users SET failed_attempts = 0, lock_until = NULL WHERE id = ?`).run(user.id);
req.session.userId = user.id
```

```javascript
// ✅ AFTER
if (!user) {
  // Run dummy hash compare so response timing matches existing accounts
  await bcrypt.compare(password.slice(0, maxPassword), DUMMY_HASH);
  return res.status(401).json({ error: 'Invalid user credentials.' });
}

// Check if the account is currently locked
if (user.locked_until && user.locked_until > Date.now()) {
  const minutesLeft = Math.ceil((user.locked_until - Date.now()) / 60000);
  return res.status(429).json({
    error: `Account is locked. Try again in ${minutesLeft} minute(s).`
  });
}

// If a previous lock expired, reset counter in both DB and local variable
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

// Success: reset lockout counters, regenerate session ID, and send response
db.prepare('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?')
  .run(user.id);

await regenerateSession(req, user.id);

return res.json({
  message: 'Login successful.',
  user: { id: user.id, full_name: user.full_name, email: user.email }
});
```

---

### Step 4: Fix `POST /api/auth/logout` (FR-02)

* **What was wrong:**
  `req.session.destroy(callback)` is asynchronous. Putting `res.clearCookie('connect.sid')` and `return res.json(...)` **outside** the callback sends `200 OK` immediately—and if `destroy` fails, calling `res.status(500)` afterward crashes with `ERR_HTTP_HEADERS_SENT`.

#### Changes to Make

```javascript
// ❌ BEFORE
req.session.destroy((err) => {
  if (err)
    return res.status(500).json({ error: 'Failed to logout' })
})

res.clearCookie('connect.sid');
return res.json({ message: 'Logout successfully' })
```

```javascript
// ✅ AFTER
req.session.destroy((err) => {
  if (err) {
    console.error('Logout error:', err);
    return res.status(500).json({ error: 'Failed to log out.' });
  }
  res.clearCookie('connect.sid');
  return res.json({ message: 'Logged out successfully.' });
});
```

---

### Step 5: Fix `PUT /api/auth/profile` (Password Update)

* **What was wrong:**
  1. `const { currentPass, newPass } = req.body;` did not check whether `req.body`, `currentPass`, or `newPass` existed, so `newPass.length` and `bcrypt.compare(currentPass, ...)` crashed with `500` instead of returning `400`.
  2. Error text said `"at least 6 characters"` even though `minPassword` was `8`.
  3. Changing the password did not enforce `maxPassword` or regenerate the session ID.

#### Changes to Make

```javascript
// ❌ BEFORE
const userId = req.session.userId;
const { currentPass, newPass } = req.body;
// ...
if (newPass.length < minPassword) {
  return res.status(400).json({ error: 'Password must be at least 6 characters.' })
}

const valid = await bcrypt.compare(currentPass, user.password_hash);
```

```javascript
// ✅ AFTER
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
// ...
const valid =
  Buffer.byteLength(currentPass, 'utf8') <= maxPassword &&
  (await bcrypt.compare(currentPass, user.password_hash));
// ...
await regenerateSession(req, userId);
```

---

### Step 6: Fix `DELETE /api/auth/account` & Export `router`

* **What was wrong:**
  1. Many HTTP clients omit the body on `DELETE` requests, leaving `req.body` as `undefined` (`req.body.password` throws `TypeError`).
  2. `req.destroy.session(...)` swapped `session` and `destroy`! Because `req.destroy` is `undefined`, Node threw `TypeError: Cannot read properties of undefined (reading 'session')` **after** deleting the user row from SQLite.
  3. `module.exports = router;` was missing at the end of the file.

#### Changes to Make

```javascript
// ❌ BEFORE
const password = req.body.password || '';
// ...
req.destroy.session(() => {
  res.clearCookie('connect.sid');
  return res.json({
    message: 'Account deleted successfully.'
  })
})
// (end of file — missing export!)
```

```javascript
// ✅ AFTER
const body = req.body || {};
const password = toString(body.password);
// ...
req.session.destroy((err) => {
  if (err) {
    console.error('Session destroy error after account deletion:', err);
  }
  res.clearCookie('connect.sid');
  return res.json({ message: 'Account deleted successfully.' });
});
// ...
module.exports = router;
```

---

### Complete Corrected File Reference (`src/routes/auth.routes.js`)

Once you finish coding the changes manually, compare your work against the complete file below:

```javascript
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

    // ---------------- Input validation ----------------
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
    // --------------------------------------------------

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

    // Check if the account is currently locked
    if (user.locked_until && user.locked_until > Date.now()) {
      const minutesLeft = Math.ceil((user.locked_until - Date.now()) / 60000);
      return res.status(429).json({
        error: `Account is locked. Try again in ${minutesLeft} minute(s).`
      });
    }

    // Reset expired lock before checking password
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

    // Success: clear failed attempts, regenerate session, and return user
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

// PUT /api/auth/profile (Update password — full_name and email are permanent)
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
      return res.status(400).json({
        error: 'Password is required to delete account.'
      });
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
```

---

### Bonus Hardening Note for `server.js` (IP Rate Limiting & Cookie Security)

Per-account lockout protects one email address, but an attacker can still spam `/register`, try 1 password across 10,000 emails, or brute-force `PUT /profile` / `DELETE /account`. When you build `server.js`, consider:

1. **Install `express-rate-limit`** (`npm install express-rate-limit`) and apply an IP limiter to `/api/auth`:
```javascript
const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // max 30 auth requests per IP per window
  message: { error: 'Too many requests from this IP. Please try again later.' }
});

app.use('/api/auth', authLimiter, require('./src/routes/auth.routes'));
```
2. **Harden your session cookie** in `server.js` by adding `sameSite: 'lax'` (protects against CSRF) and `secure: process.env.NODE_ENV === 'production'`:
```javascript
cookie: {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 1000 * 60 * 60 * 2
}
```
