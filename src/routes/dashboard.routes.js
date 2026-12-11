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
        LEFT JOIN categories c ON l.category_id = c.id AND c.user_id = l.user_id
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
        LEFT JOIN categories c ON l.category_id = c.id AND c.user_id = l.user_id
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
