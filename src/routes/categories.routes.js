// src/routes/categories.routes.js
const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Protect all category routes
router.use(requireAuth);

function toString(value) {
  return typeof value === 'string' ? value : '';
}

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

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
    const body = req.body || {};
    const name = toString(body.name).trim();
    const description = toString(body.description).trim() || null;
    const color = toString(body.color).trim() || '#2563eb';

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
      .prepare('SELECT id, name, description, color, created_at FROM categories WHERE id = ? AND user_id = ?')
      .get(result.lastInsertRowid, req.session.userId);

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
    const categoryId = parseId(req.params.id);
    if (!categoryId) {
      return res.status(400).json({ error: 'Invalid category ID.' });
    }

    const body = req.body || {};
    const name = toString(body.name).trim();
    const description = toString(body.description).trim() || null;
    const color = toString(body.color).trim() || '#2563eb';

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
    const categoryId = parseId(req.params.id);
    if (!categoryId) {
      return res.status(400).json({ error: 'Invalid category ID.' });
    }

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
