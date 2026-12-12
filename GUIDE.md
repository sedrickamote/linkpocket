Developing **LinkPocket** from start to finish works best in structured phases—moving from database setup and authentication to core CRUD features, frontend integration, and final testing against your Test Plan (TC-01 through TC-14).

---

### Phase 1: Project Initialization & Environment Setup

Set up a single unified repository where Express serves both your REST API and your frontend files (`public/`).

1. **Initialize the project and install dependencies:**
```bash
mkdir linkpocket && cd linkpocket
npm init -y
npm install express better-sqlite3 bcrypt express-session dotenv
npm install --save-dev nodemon

```


* **`better-sqlite3`**: Synchronous, fast SQLite driver for Node.js.
* **`bcrypt`**: Hashes passwords securely (Section 10).
* **`express-session`**: Manages user login sessions.


2. **Create the folder structure:**
```text
linkpocket/
├── database/            # Stores linkpocket.db (gitignored)
├── public/              # Frontend HTML, CSS, JS
│   ├── css/
│   ├── js/
│   ├── index.html       # Landing page
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── links.html       # My Links (CRUD + Search/Filter)
│   ├── categories.html
│   └── profile.html
├── src/
│   ├── config/
│   │   └── db.js        # SQLite connection & schema
│   ├── middleware/
│   │   └── auth.js      # Protects private routes
│   └── routes/
│       ├── auth.routes.js
│       ├── categories.routes.js
│       ├── links.routes.js
│       └── dashboard.routes.js
├── .env
├── .gitignore
└── server.js

```


3. **Configure `.env` and `.gitignore`:**
* In `.env`:
```env
PORT=3000
SESSION_SECRET=replace_with_a_long_random_secret_string

```


* In `.gitignore`:
```text
node_modules/
.env
database/*.db
database/*.sqlite
database/*.sqlite3
database/*.sql

```





---

### Phase 2: Database Layer (SQLite Schema) — **Current Status: Implemented (Core + Users Tables)**

`src/config/db.js` is implemented using `better-sqlite3`, creating `database/linkpocket.db`, enabling foreign key constraints, and defining the 5 tables (`categories`, `links`, `tags`, `link_tags`, and `users`) along with performance indexes.

```javascript
// src/config/db.js
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname, '../../database');
// condition to mkdir if not exists
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
};
console.log('Database directory is ready.');

const db = new Database(path.join(dbDir, 'linkpocket.db'));

db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    color TEXT DEFAULT '#2563eb',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    notes TEXT,
    is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
    visit_count INTEGER NOT NULL DEFAULT 0,
    last_visited_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS link_tags (
    link_id INTEGER NOT NULL,
    tag_id INTEGER NOT NULL,
    PRIMARY KEY (link_id, tag_id),
    FOREIGN KEY (link_id) REFERENCES links(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_links_category_id ON links(category_id);
  CREATE INDEX IF NOT EXISTS idx_links_is_favorite ON links(is_favorite);
  CREATE INDEX IF NOT EXISTS idx_links_created_at ON links(created_at);
  CREATE INDEX IF NOT EXISTS idx_link_tags_tag_id ON link_tags(tag_id);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  failed_attempts INTEGER DEFAULT 0,
  locked_until INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);


module.exports = db;
```

**Schema Status & Differences to Keep in Mind:**
* **Implemented enhancements:**
  * Primary keys use `id` across `categories`, `links`, `tags`, and `users`.
  * `users` uses `full_name` and includes brute-force lockout tracking (`failed_attempts`, `locked_until`).
  * `categories` includes `description` and `color` (default `#2563eb`).
  * `links` uses `notes` (instead of `description`), enforces `CHECK (is_favorite IN (0, 1))`, and tracks `visit_count` and `last_visited_at`.
  * `tags.name` uses `COLLATE NOCASE` for case-insensitive uniqueness and includes `created_at`.
  * Indexes are created for `links(category_id)`, `links(is_favorite)`, `links(created_at)`, and `link_tags(tag_id)`.
* **Pending for Multi-User Data Isolation (Phase 4 / TC-14):**
  * `user_id` foreign keys on `categories`, `links`, and `tags` are **not yet added** in `src/config/db.js`. Before implementing Phase 4 routes, add `user_id INTEGER NOT NULL` with `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE` on `categories`, `links`, and `tags` (using `UNIQUE(user_id, name)` on `categories` and `tags` instead of global `UNIQUE`, and optionally `COLLATE NOCASE` on `users.email`). If `database/linkpocket.db` already exists, delete it once after updating `db.js` so the updated tables are recreated cleanly.
* **Category Deletion Behavior (FR-13 / TC-11):**
  * `links.category_id` currently uses `ON DELETE SET NULL` (deleting a category unassigns its links rather than blocking deletion). To enforce **FR-13**, either change this to `ON DELETE RESTRICT` or check for existing links in `DELETE /api/categories/:id` before deleting.

---

### Phase 3: Authentication & Security Middleware

Implement Modules 1 & Section 10 security rules before building feature endpoints.

1. **Auth Guard (`src/middleware/auth.js`):**
```javascript
function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Unauthorized. Please log in.' });
  }
  next();
}
module.exports = { requireAuth };

```


2. **Auth Routes (`src/routes/auth.routes.js`):**
* `POST /api/auth/register` (**FR-01**): Safely validate `full_name`, `email`, and `password` (`8–72` UTF-8 bytes, without trimming password whitespace), check/handle `SQLITE_CONSTRAINT_UNIQUE`, hash with `await bcrypt.hash(password, 10)`, insert user, and regenerate the session ID (`req.session.regenerate`) to prevent session fixation.
* `POST /api/auth/login` (**FR-02**): Find user by email (comparing against a `DUMMY_HASH` when missing to mitigate timing enumeration), enforce a 5-attempt / 5-minute lockout (`failed_attempts`, `locked_until`), verify password with `await bcrypt.compare(password, user.password_hash)`, reset lockout counters, regenerate the session ID, and return user JSON.
* `POST /api/auth/logout` (**FR-02**): Call `req.session.destroy()` and clear `connect.sid` **inside** the destroy callback.
* `GET /api/auth/me`: Return the currently logged-in user's profile (`id`, `full_name`, `email`, `created_at`, protected by `requireAuth`).
* `PUT /api/auth/profile` & `DELETE /api/auth/account` (**Section 6.3**): Update password (`currentPass` / `newPass`, keeping `full_name` and `email` permanent) and regenerate the session, or verify password before deleting the account (cascade deletes all user data) and destroying the session.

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
```



---

### Phase 4: Core Backend Modules (API Routes)

Every SQL query **must** include `WHERE user_id = ?` using `req.session.userId` so users can never read or modify another user's records (**TC-14**).

#### 1. Category Management (`src/routes/categories.routes.js` — FR-12, FR-13)

* `GET /api/categories`: Query categories (`id`, `name`, `description`, `color`, `created_at`) with a `LEFT JOIN` on `links` using `COUNT(links.id)` to display link counts per category.
* `POST /api/categories`: Insert new category (`name`, optional `description` and `color`); catch `SQLITE_CONSTRAINT_UNIQUE` to warn if the name already exists.
* `PUT /api/categories/:id`: Update category (`WHERE id = ? AND user_id = ?`).
* `DELETE /api/categories/:id`: Check if any links reference the category first and return status `400` with *"Cannot delete category while it still contains links"* to satisfy **FR-13** / **TC-11**.

```javascript
// src/routes/categories.routes.js
const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Protect all category routes
router.use(requireAuth);

// GET /api/categories — List user's categories with link counts
router.get('/', (req, res) => {
  try {
    const categories = db
      .prepare(`
        SELECT
          c.id,
          c.name,
          c.description,
          c.color,
          c.created_at,
          COUNT(l.id) AS link_count
        FROM categories c
        LEFT JOIN links l ON l.category_id = c.id AND l.user_id = c.user_id
        WHERE c.user_id = ?
        GROUP BY c.id
        ORDER BY c.name ASC
      `)
      .all(req.session.userId);

    return res.json({ categories });
  } catch (err) {
    console.error('Get categories error:', err);
    return res.status(500).json({ error: 'Failed to load categories.' });
  }
});

// POST /api/categories — Create a new category (FR-12)
router.post('/', (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    const description = (req.body.description || '').trim() || null;
    const color = (req.body.color || '').trim() || '#2563eb';

    if (!name) {
      return res.status(400).json({ error: 'Category name is required.' });
    }

    const result = db
      .prepare(`
        INSERT INTO categories (user_id, name, description, color)
        VALUES (?, ?, ?, ?)
      `)
      .run(req.session.userId, name, description, color);

    const category = db
      .prepare('SELECT id, name, description, color, created_at FROM categories WHERE id = ?')
      .get(result.lastInsertRowid);

    return res.status(201).json({ category });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'A category with this name already exists.' });
    }
    console.error('Create category error:', err);
    return res.status(500).json({ error: 'Failed to create category.' });
  }
});

// PUT /api/categories/:id — Rename or update a category (FR-12)
router.put('/:id', (req, res) => {
  try {
    const categoryId = Number(req.params.id);
    const name = (req.body.name || '').trim();
    const description = (req.body.description || '').trim() || null;
    const color = (req.body.color || '').trim() || '#2563eb';

    if (!name) {
      return res.status(400).json({ error: 'Category name is required.' });
    }

    const result = db
      .prepare(`
        UPDATE categories
        SET name = ?, description = ?, color = ?
        WHERE id = ? AND user_id = ?
      `)
      .run(name, description, color, categoryId, req.session.userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Category not found.' });
    }

    const category = db
      .prepare('SELECT id, name, description, color, created_at FROM categories WHERE id = ? AND user_id = ?')
      .get(categoryId, req.session.userId);

    return res.json({ category });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'A category with this name already exists.' });
    }
    console.error('Update category error:', err);
    return res.status(500).json({ error: 'Failed to update category.' });
  }
});

// DELETE /api/categories/:id — Delete empty category only (FR-13 / TC-11)
router.delete('/:id', (req, res) => {
  try {
    const categoryId = Number(req.params.id);
    const userId = req.session.userId;

    const category = db
      .prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?')
      .get(categoryId, userId);

    if (!category) {
      return res.status(404).json({ error: 'Category not found.' });
    }

    const { linkCount } = db
      .prepare('SELECT COUNT(*) AS linkCount FROM links WHERE category_id = ? AND user_id = ?')
      .get(categoryId, userId);

    if (linkCount > 0) {
      return res.status(400).json({
        error: 'Cannot delete category while it still contains links.'
      });
    }

    db.prepare('DELETE FROM categories WHERE id = ? AND user_id = ?').run(categoryId, userId);

    return res.json({ message: 'Category deleted successfully.' });
  } catch (err) {
    console.error('Delete category error:', err);
    return res.status(500).json({ error: 'Failed to delete category.' });
  }
});

module.exports = router;
```

#### 2. Link & Tag Management (`src/routes/links.routes.js` — FR-04 to FR-17)

* **URL Validation Helper (FR-09):**
```javascript
function isValidUrl(str) {
  try {
    const url = new URL(str);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

```


* **Duplicate Check Endpoint (`GET /api/links/check-duplicate?url=...` — FR-10):**
Call this before saving (or inside `POST /api/links` unless `?force=true` is passed) so the frontend can display a warning dialog allowing the user to cancel or save anyway.
* **Create & Update Links (`POST /api/links`, `PUT /api/links/:id`):**
Use `db.transaction(() => { ... })` so inserting/updating the link and syncing its tags (`tags` + `link_tags`) happen atomically. On `PUT`, explicitly set `updated_at = CURRENT_TIMESTAMP`.
* **Toggle Favorite (`PATCH /api/links/:id/favorite` — FR-11):**
Flip `is_favorite` between `0` and `1`.
* **Search, Filter, and Sort (`GET /api/links` — FR-15, FR-16, FR-17):**
Build the SQL query dynamically using parameterized `?` placeholders (preventing SQL injection):
* `search`: `AND (l.title LIKE ? OR l.url LIKE ? OR l.notes LIKE ? OR t.name LIKE ?)`
* `category`: `AND l.category_id = ?`
* `favorite`: `AND l.is_favorite = 1`
* `sort`: Whitelist allowed sort values (`newest` $\rightarrow$ `l.created_at DESC`, `title` $\rightarrow$ `l.title ASC`, `updated` $\rightarrow$ `l.updated_at DESC`)—never interpolate raw user input into `ORDER BY`.



#### 3. Dashboard Summary (`src/routes/dashboard.routes.js` — FR-18)

* `GET /api/dashboard`: Run queries for total links, total categories, total favorites, 5 most recently added links (`ORDER BY created_at DESC LIMIT 5`), and favorite links (`WHERE is_favorite = 1`).

```javascript
// src/routes/dashboard.routes.js
const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Protect dashboard routes
router.use(requireAuth);

// GET /api/dashboard (FR-18)
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;

    const { totalLinks } = db
      .prepare('SELECT COUNT(*) AS totalLinks FROM links WHERE user_id = ?')
      .get(userId);

    const { totalCategories } = db
      .prepare('SELECT COUNT(*) AS totalCategories FROM categories WHERE user_id = ?')
      .get(userId);

    const { totalFavorites } = db
      .prepare('SELECT COUNT(*) AS totalFavorites FROM links WHERE user_id = ? AND is_favorite = 1')
      .get(userId);

    const recentLinks = db
      .prepare(`
        SELECT
          l.id,
          l.title,
          l.url,
          l.notes,
          l.is_favorite,
          l.created_at,
          c.name AS category_name,
          c.color AS category_color
        FROM links l
        LEFT JOIN categories c ON l.category_id = c.id
        WHERE l.user_id = ?
        ORDER BY l.created_at DESC
        LIMIT 5
      `)
      .all(userId);

    const favoriteLinks = db
      .prepare(`
        SELECT
          l.id,
          l.title,
          l.url,
          l.notes,
          l.is_favorite,
          l.updated_at,
          c.name AS category_name,
          c.color AS category_color
        FROM links l
        LEFT JOIN categories c ON l.category_id = c.id
        WHERE l.user_id = ? AND l.is_favorite = 1
        ORDER BY l.updated_at DESC
      `)
      .all(userId);

    return res.json({
      stats: {
        totalLinks,
        totalCategories,
        totalFavorites
      },
      recentLinks,
      favoriteLinks
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return res.status(500).json({ error: 'Failed to load dashboard summary.' });
  }
});

module.exports = router;
```

---

### Phase 5: Server Entry Point (`server.js`)

Wire middleware, static file hosting, and API routes together:

```javascript
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 2 // 2-hour session expiry
  }
}));

app.use('/api/auth', require('./src/routes/auth.routes'));
app.use('/api/categories', require('./src/routes/categories.routes'));
app.use('/api/links', require('./src/routes/links.routes'));
app.use('/api/dashboard', require('./src/routes/dashboard.routes'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`LinkPocket running at http://localhost:${PORT}`));

```

---

### Phase 6: Frontend Implementation (`public/`)

Build clean, responsive pages using Bootstrap 5 or Tailwind CSS CDN and vanilla `fetch()` calls.

1. **Shared Layout & XSS Protection (Section 10):**
Create `public/js/utils.js` with an HTML-escaping helper so user-entered titles and descriptions cannot execute injected scripts:
```javascript
function escapeHtml(str = '') {
  return str.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

```


2. **Pages to Build (Section 8):**
* `index.html`: Landing page with Login / Register links.
* `register.html` & `login.html`: Forms submitting JSON via `fetch('/api/auth/...')`, redirecting to `dashboard.html` on success.
* `dashboard.html`: Fetches `/api/dashboard` and renders summary cards + recent/favorite lists.
* `links.html`: Search bar, category/favorite filters, sort dropdown, link cards with favorite star toggle, Add/Edit modal, duplicate URL confirmation prompt, and delete confirmation dialog (`confirm()` or Bootstrap modal).
* `categories.html`: List of categories with badge counts, inline rename, add form, and delete button displaying the server's error message if links still exist.
* `profile.html`: Forms to update profile/password and delete account.



---

### Phase 7: Verification Against Your Testing Plan

Before submitting or deploying, run through all 14 test cases in **Section 11**:

| Test ID           | Verification Step                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **TC-01 – TC-03** | Register a new user, attempt duplicate email registration, and test wrong-password rejection.                                      |
| **TC-04 – TC-06** | Save a valid link, test an invalid string like `not-a-url`, and save the same URL twice to verify the duplicate warning.           |
| **TC-07 – TC-10** | Create two accounts; verify Account A only sees its own links, edits update `updated_at`, and canceling delete preserves the link. |
| **TC-11**         | Attempt to delete a category containing at least one link; verify deletion is blocked until links are moved or deleted.            |
| **TC-12 – TC-13** | Test keyword search across titles/tags and filter by category and favorite status.                                                 |
| **TC-14**         | Log in as User B and send `GET /api/links/1` or `DELETE /api/links/1` (owned by User A); confirm `404`/`403` access denial.        |