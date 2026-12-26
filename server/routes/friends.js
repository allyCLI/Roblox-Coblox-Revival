const express = require('express');
const db = require('../db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, (req, res) => {
  const rows = db.prepare(`
    SELECT u.id, u.username, u.display_name FROM friends f
    JOIN users u ON u.id = CASE WHEN f.user_id = ? THEN f.friend_id ELSE f.user_id END
    WHERE (f.user_id = ? OR f.friend_id = ?) AND f.status = 'accepted'
  `).all(req.user.id, req.user.id, req.user.id);
  res.json({ friends: rows });
});

router.get('/pending', authRequired, (req, res) => {
  const rows = db.prepare(`
    SELECT f.id, u.id AS user_id, u.username, u.display_name FROM friends f
    JOIN users u ON u.id = f.user_id
    WHERE f.friend_id = ? AND f.status = 'pending'
  `).all(req.user.id);
  res.json({ pending: rows });
});

router.post('/:username', authRequired, (req, res) => {
  const target = db.prepare('SELECT id FROM users WHERE username = ?').get(req.params.username);
  if (!target) return res.status(404).json({ error: 'user not found' });
  if (target.id === req.user.id) return res.status(400).json({ error: 'cannot friend yourself' });
  try {
    db.prepare('INSERT INTO friends (user_id, friend_id, status) VALUES (?,?,?)').run(req.user.id, target.id, 'pending');
    res.json({ ok: true });
  } catch (e) {
    if (String(e).includes('UNIQUE')) return res.status(409).json({ error: 'already requested' });
    res.status(500).json({ error: 'server error' });
  }
});

router.post('/:id/accept', authRequired, (req, res) => {
  const f = db.prepare('SELECT * FROM friends WHERE id = ?').get(req.params.id);
  if (!f || f.friend_id !== req.user.id) return res.status(404).json({ error: 'not found' });
  db.prepare('UPDATE friends SET status = ? WHERE id = ?').run('accepted', f.id);
  // mirror
  try { db.prepare('INSERT INTO friends (user_id, friend_id, status) VALUES (?,?,?)').run(f.friend_id, f.user_id, 'accepted'); } catch (e) {}
  res.json({ ok: true });
});

module.exports = router;
