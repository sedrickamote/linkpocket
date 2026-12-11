// src/routes/links.routes.js
const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Protect all link routes
router.use(requireAuth);

const SORT_COLUMNS = {
  newest: 'l.created_at DESC, l.id DESC',
  title: 'l.title COLLATE NOCASE ASC, l.id DESC',
  updated: 'l.updated_at DESC, l.id DESC'
};

function toString(value) {
  return typeof value === 'string' ? value : '';
}

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function isValidUrl(str) {
  try {
    const url = new URL(str);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeTags(rawTags) {
  const items = Array.isArray(rawTags)
    ? rawTags
    : typeof rawTags === 'string'
      ? rawTags.split(',')
      : [];

  const unique = new Map();
  for (const item of items) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!unique.has(key)) {
      unique.set(key, trimmed);
    }
  }
  return Array.from(unique.values());
}

function syncLinkTags(userId, linkId, tagNames) {
  db.prepare('DELETE FROM link_tags WHERE link_id = ?').run(linkId);
  if (tagNames.length === 0) return;

  const insertTag = db.prepare('INSERT OR IGNORE INTO tags (user_id, name) VALUES (?, ?)');
  const findTag = db.prepare('SELECT id FROM tags WHERE user_id = ? AND name = ?');
  const insertLinkTag = db.prepare('INSERT OR IGNORE INTO link_tags (link_id, tag_id) VALUES (?, ?)');

  for (const tagName of tagNames) {
    insertTag.run(userId, tagName);
    const tagRow = findTag.get(userId, tagName);
    if (tagRow) {
      insertLinkTag.run(linkId, tagRow.id);
    }
  }
}

function attachTags(links) {
  if (links.length === 0) return links;

  const placeholders = links.map(() => '?').join(', ');
  const linkIds = links.map((l) => l.id);
  const tagRows = db
    .prepare(`
      SELECT lt.link_id, t.name
      FROM link_tags lt
      JOIN tags t ON t.id = lt.tag_id
      WHERE lt.link_id IN (${placeholders})
      ORDER BY t.name ASC
    `)
    .all(...linkIds);

  const tagsByLinkId = new Map();
  for (const row of tagRows) {
    if (!tagsByLinkId.has(row.link_id)) {
      tagsByLinkId.set(row.link_id, []);
    }
    tagsByLinkId.get(row.link_id).push(row.name);
  }

  return links.map((link) => ({
    ...link,
    tags: tagsByLinkId.get(link.id) || []
  }));
}

function getLinkByIdForUser(linkId, userId) {
  const link = db
    .prepare(`
      SELECT
        l.id,
        l.category_id,
        l.title,
        l.url,
        l.notes,
        l.is_favorite,
        l.visit_count,
        l.last_visited_at,
        l.created_at,
        l.updated_at,
        c.name AS category_name,
        c.color AS category_color
      FROM links l
      LEFT JOIN categories c ON l.category_id = c.id AND c.user_id = l.user_id
      WHERE l.id = ? AND l.user_id = ?
    `)
    .get(linkId, userId);

  if (!link) return null;
  return attachTags([link])[0];
}

function resolveCategoryId(rawCategoryId, userId) {
  if (rawCategoryId === undefined || rawCategoryId === null || rawCategoryId === '') {
    return { valid: true, value: null };
  }
  const categoryId = parseId(rawCategoryId);
  if (!categoryId) {
    return { valid: false, error: 'Invalid category ID.' };
  }
  const category = db
    .prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?')
    .get(categoryId, userId);
  if (!category) {
    return { valid: false, error: 'Selected category was not found.' };
  }
  return { valid: true, value: categoryId };
}

// GET /api/links — Search, filter, and sort user's links (FR-15, FR-16, FR-17)
router.get('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const search = toString(req.query.search).trim();
    const categoryParam = toString(req.query.category).trim();
    const favoriteParam = toString(req.query.favorite).trim();
    const sortParam = toString(req.query.sort).trim();

    const conditions = ['l.user_id = ?'];
    const params = [userId];

    if (search) {
      const pattern = `%${search}%`;
      conditions.push(`(
        l.title LIKE ?
        OR l.url LIKE ?
        OR COALESCE(l.notes, '') LIKE ?
        OR EXISTS (
          SELECT 1
          FROM link_tags lt
          JOIN tags t ON t.id = lt.tag_id
          WHERE lt.link_id = l.id AND t.name LIKE ?
        )
      )`);
      params.push(pattern, pattern, pattern, pattern);
    }

    if (categoryParam) {
      const categoryId = parseId(categoryParam);
      if (!categoryId) {
        return res.status(400).json({ error: 'Invalid category filter.' });
      }
      conditions.push('l.category_id = ?');
      params.push(categoryId);
    }

    if (favoriteParam === '1' || favoriteParam === 'true') {
      conditions.push('l.is_favorite = 1');
    }

    const orderBy = SORT_COLUMNS[sortParam] || SORT_COLUMNS.newest;

    const rows = db
      .prepare(`
        SELECT
          l.id,
          l.category_id,
          l.title,
          l.url,
          l.notes,
          l.is_favorite,
          l.visit_count,
          l.last_visited_at,
          l.created_at,
          l.updated_at,
          c.name AS category_name,
          c.color AS category_color
        FROM links l
        LEFT JOIN categories c ON l.category_id = c.id AND c.user_id = l.user_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY ${orderBy}
      `)
      .all(...params);

    return res.json({ links: attachTags(rows) });
  } catch (err) {
    console.error('Get links error:', err);
    return res.status(500).json({ error: 'Failed to load links.' });
  }
});

// GET /api/links/check-duplicate?url=... (FR-10)
router.get('/check-duplicate', (req, res) => {
  try {
    const url = toString(req.query.url).trim();
    if (!url) {
      return res.status(400).json({ error: 'URL query parameter is required.' });
    }

    const existing = db
      .prepare('SELECT id, title, url FROM links WHERE user_id = ? AND url = ?')
      .get(req.session.userId, url);

    return res.json({
      exists: Boolean(existing),
      link: existing || null
    });
  } catch (err) {
    console.error('Check duplicate link error:', err);
    return res.status(500).json({ error: 'Failed to check duplicate URL.' });
  }
});

// GET /api/links/:id — Get single link owned by current user (TC-14)
router.get('/:id', (req, res) => {
  try {
    const linkId = parseId(req.params.id);
    if (!linkId) {
      return res.status(400).json({ error: 'Invalid link ID.' });
    }

    const link = getLinkByIdForUser(linkId, req.session.userId);
    if (!link) {
      return res.status(404).json({ error: 'Link not found.' });
    }

    return res.json({ link });
  } catch (err) {
    console.error('Get link error:', err);
    return res.status(500).json({ error: 'Failed to load link.' });
  }
});

// POST /api/links — Create a new link with optional tags (FR-04, FR-09, FR-10)
router.post('/', (req, res) => {
  try {
    const userId = req.session.userId;
    const body = req.body || {};
    const title = toString(body.title).trim();
    const url = toString(body.url).trim();
    const notes = toString(body.notes ?? body.description).trim() || null;
    const isFavorite = body.is_favorite ? 1 : 0;
    const tags = normalizeTags(body.tags);
    const force = req.query.force === 'true' || body.force === true;

    if (!title || !url) {
      return res.status(400).json({ error: 'Title and URL are required.' });
    }

    if (!isValidUrl(url)) {
      return res.status(400).json({ error: 'Please enter a valid http:// or https:// URL.' });
    }

    const categoryResult = resolveCategoryId(body.category_id, userId);
    if (!categoryResult.valid) {
      return res.status(400).json({ error: categoryResult.error });
    }

    if (!force) {
      const duplicate = db
        .prepare('SELECT id, title, url FROM links WHERE user_id = ? AND url = ?')
        .get(userId, url);
      if (duplicate) {
        return res.status(409).json({
          error: 'This URL is already saved in your library.',
          duplicate
        });
      }
    }

    const saveLinkTx = db.transaction(() => {
      const result = db
        .prepare(`
          INSERT INTO links (user_id, category_id, title, url, notes, is_favorite)
          VALUES (?, ?, ?, ?, ?, ?)
        `)
        .run(userId, categoryResult.value, title, url, notes, isFavorite);

      syncLinkTags(userId, result.lastInsertRowid, tags);
      return result.lastInsertRowid;
    });

    const newLinkId = saveLinkTx();
    const link = getLinkByIdForUser(newLinkId, userId);

    return res.status(201).json({ link });
  } catch (err) {
    console.error('Create link error:', err);
    return res.status(500).json({ error: 'Failed to save link.' });
  }
});

// PUT /api/links/:id — Update link and sync tags (FR-06, TC-09)
router.put('/:id', (req, res) => {
  try {
    const linkId = parseId(req.params.id);
    if (!linkId) {
      return res.status(400).json({ error: 'Invalid link ID.' });
    }

    const userId = req.session.userId;
    const existing = db
      .prepare('SELECT id FROM links WHERE id = ? AND user_id = ?')
      .get(linkId, userId);

    if (!existing) {
      return res.status(404).json({ error: 'Link not found.' });
    }

    const body = req.body || {};
    const title = toString(body.title).trim();
    const url = toString(body.url).trim();
    const notes = toString(body.notes ?? body.description).trim() || null;
    const hasFavorite = body.is_favorite !== undefined;
    const isFavorite = body.is_favorite ? 1 : 0;
    const hasTags = body.tags !== undefined;
    const tags = hasTags ? normalizeTags(body.tags) : null;

    if (!title || !url) {
      return res.status(400).json({ error: 'Title and URL are required.' });
    }

    if (!isValidUrl(url)) {
      return res.status(400).json({ error: 'Please enter a valid http:// or https:// URL.' });
    }

    const categoryResult = resolveCategoryId(body.category_id, userId);
    if (!categoryResult.valid) {
      return res.status(400).json({ error: categoryResult.error });
    }

    const updateLinkTx = db.transaction(() => {
      if (hasFavorite) {
        db.prepare(`
          UPDATE links
          SET category_id = ?, title = ?, url = ?, notes = ?, is_favorite = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ? AND user_id = ?
        `).run(categoryResult.value, title, url, notes, isFavorite, linkId, userId);
      } else {
        db.prepare(`
          UPDATE links
          SET category_id = ?, title = ?, url = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ? AND user_id = ?
        `).run(categoryResult.value, title, url, notes, linkId, userId);
      }

      if (hasTags) {
        syncLinkTags(userId, linkId, tags);
      }
    });

    updateLinkTx();
    const link = getLinkByIdForUser(linkId, userId);

    return res.json({ link });
  } catch (err) {
    console.error('Update link error:', err);
    return res.status(500).json({ error: 'Failed to update link.' });
  }
});

// PATCH /api/links/:id/favorite — Toggle favorite status (FR-11)
router.patch('/:id/favorite', (req, res) => {
  try {
    const linkId = parseId(req.params.id);
    if (!linkId) {
      return res.status(400).json({ error: 'Invalid link ID.' });
    }

    const userId = req.session.userId;
    const result = db
      .prepare(`
        UPDATE links
        SET is_favorite = CASE WHEN is_favorite = 1 THEN 0 ELSE 1 END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
      `)
      .run(linkId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Link not found.' });
    }

    const link = getLinkByIdForUser(linkId, userId);
    return res.json({ link });
  } catch (err) {
    console.error('Toggle favorite error:', err);
    return res.status(500).json({ error: 'Failed to toggle favorite.' });
  }
});

// PATCH /api/links/:id/visit — Record a visit to a link
router.patch('/:id/visit', (req, res) => {
  try {
    const linkId = parseId(req.params.id);
    if (!linkId) {
      return res.status(400).json({ error: 'Invalid link ID.' });
    }

    const userId = req.session.userId;
    const result = db
      .prepare(`
        UPDATE links
        SET visit_count = visit_count + 1,
            last_visited_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
      `)
      .run(linkId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Link not found.' });
    }

    const link = getLinkByIdForUser(linkId, userId);
    return res.json({ link });
  } catch (err) {
    console.error('Record visit error:', err);
    return res.status(500).json({ error: 'Failed to record link visit.' });
  }
});

// DELETE /api/links/:id — Delete a link owned by current user (FR-07, TC-10, TC-14)
router.delete('/:id', (req, res) => {
  try {
    const linkId = parseId(req.params.id);
    if (!linkId) {
      return res.status(400).json({ error: 'Invalid link ID.' });
    }

    const result = db
      .prepare('DELETE FROM links WHERE id = ? AND user_id = ?')
      .run(linkId, req.session.userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Link not found.' });
    }

    return res.json({ message: 'Link deleted successfully.' });
  } catch (err) {
    console.error('Delete link error:', err);
    return res.status(500).json({ error: 'Failed to delete link.' });
  }
});

module.exports = router;
