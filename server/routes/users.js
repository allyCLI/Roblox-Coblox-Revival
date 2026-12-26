const express = require('express');
const db = require('../db');
const { authRequired, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/me', authRequired, (req, res) => {
  const user = db.prepare('SELECT id, username, email, display_name, bio, robux, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'not found' });
  res.json({ user });
});

router.patch('/me', authRequired, (req, res) => {
  const { display_name, bio } = req.body || {};
  db.prepare('UPDATE users SET display_name = COALESCE(?, display_name), bio = COALESCE(?, bio) WHERE id = ?')
    .run(display_name, bio, req.user.id);
  const user = db.prepare('SELECT id, username, email, display_name, bio, robux, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json({ user });
});

router.get('/:username', optionalAuth, (req, res) => {
  const user = db.prepare('SELECT id, username, display_name, bio, robux, created_at FROM users WHERE username = ?').get(req.params.username);
  if (!user) return res.status(404).json({ error: 'not found' });
  const games = db.prepare('SELECT id, name, description, thumbnail, visits, likes, created_at FROM games WHERE owner_id = ? ORDER BY created_at DESC').all(user.id);
  const inv = db.prepare('SELECT ci.id, ci.name, ci.type, ci.thumbnail FROM inventory i JOIN catalog_items ci ON ci.id = i.item_id WHERE i.user_id = ?').all(user.id);
  res.json({ user, games, inventory: inv });
});

module.exports = router;
