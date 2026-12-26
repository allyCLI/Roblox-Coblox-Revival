const express = require('express');
const db = require('../db');
const { authRequired, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, (req, res) => {
  const q = (req.query.q || '').trim();
  const sort = req.query.sort || 'visits';
  let sql = 'SELECT g.id, g.name, g.description, g.thumbnail, g.visits, g.likes, g.created_at, u.username AS owner FROM games g JOIN users u ON u.id = g.owner_id';
  const params = [];
  if (q) { sql += ' WHERE g.name LIKE ?'; params.push('%' + q + '%'); }
  if (sort === 'new') sql += ' ORDER BY g.created_at DESC';
  else if (sort === 'likes') sql += ' ORDER BY g.likes DESC';
  else sql += ' ORDER BY g.visits DESC';
  sql += ' LIMIT 60';
  res.json({ games: db.prepare(sql).all(...params) });
});

router.get('/:id', optionalAuth, (req, res) => {
  const g = db.prepare('SELECT g.*, u.username AS owner FROM games g JOIN users u ON u.id = g.owner_id WHERE g.id = ?').get(req.params.id);
  if (!g) return res.status(404).json({ error: 'not found' });
  db.prepare('UPDATE games SET visits = visits + 1 WHERE id = ?').run(g.id);
  g.visits += 1;
  res.json({ game: g });
});

router.post('/', authRequired, (req, res) => {
  const { name, description, thumbnail } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name required' });
  const r = db.prepare('INSERT INTO games (owner_id, name, description, thumbnail) VALUES (?,?,?,?)')
    .run(req.user.id, name, description || '', thumbnail || '');
  const g = db.prepare('SELECT * FROM games WHERE id = ?').get(r.lastInsertRowid);
  res.json({ game: g });
});

router.patch('/:id', authRequired, (req, res) => {
  const g = db.prepare('SELECT * FROM games WHERE id = ?').get(req.params.id);
  if (!g) return res.status(404).json({ error: 'not found' });
  if (g.owner_id !== req.user.id) return res.status(403).json({ error: 'not owner' });
  const { name, description, thumbnail } = req.body || {};
  db.prepare('UPDATE games SET name = COALESCE(?, name), description = COALESCE(?, description), thumbnail = COALESCE(?, thumbnail) WHERE id = ?')
    .run(name, description, thumbnail, g.id);
  res.json({ game: db.prepare('SELECT * FROM games WHERE id = ?').get(g.id) });
});

router.post('/:id/like', authRequired, (req, res) => {
  db.prepare('UPDATE games SET likes = likes + 1 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
