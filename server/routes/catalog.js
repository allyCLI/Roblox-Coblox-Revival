const express = require('express');
const db = require('../db');
const { authRequired, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, (req, res) => {
  const type = req.query.type;
  let sql = 'SELECT * FROM catalog_items';
  const params = [];
  if (type) { sql += ' WHERE type = ?'; params.push(type); }
  sql += ' ORDER BY created_at DESC LIMIT 100';
  res.json({ items: db.prepare(sql).all(...params) });
});

router.post('/:id/buy', authRequired, (req, res) => {
  const item = db.prepare('SELECT * FROM catalog_items WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'not found' });
  const user = db.prepare('SELECT robux FROM users WHERE id = ?').get(req.user.id);
  if (user.robux < item.price) return res.status(400).json({ error: 'not enough robux' });
  try {
    db.exec('BEGIN');
    try {
      db.prepare('INSERT INTO inventory (user_id, item_id) VALUES (?,?)').run(req.user.id, item.id);
      db.prepare('UPDATE users SET robux = robux - ? WHERE id = ?').run(item.price, req.user.id);
      db.exec('COMMIT');
    } catch (txErr) {
      db.exec('ROLLBACK');
      throw txErr;
    }
    res.json({ ok: true });
  } catch (e) {
    if (String(e).includes('UNIQUE')) return res.status(409).json({ error: 'already owned' });
    res.status(500).json({ error: 'server error' });
  }
});

router.get('/inventory/me', authRequired, (req, res) => {
  const items = db.prepare('SELECT ci.*, i.equipped, i.acquired_at FROM inventory i JOIN catalog_items ci ON ci.id = i.item_id WHERE i.user_id = ?').all(req.user.id);
  res.json({ items });
});

router.post('/inventory/:itemId/equip', authRequired, (req, res) => {
  const inv = db.prepare('SELECT * FROM inventory WHERE user_id = ? AND item_id = ?').get(req.user.id, req.params.itemId);
  if (!inv) return res.status(404).json({ error: 'not owned' });
  const item = db.prepare('SELECT type FROM catalog_items WHERE id = ?').get(req.params.itemId);
  // unequip same type
  db.prepare('UPDATE inventory SET equipped = 0 WHERE user_id = ? AND item_id IN (SELECT id FROM catalog_items WHERE type = ?)').run(req.user.id, item.type);
  db.prepare('UPDATE inventory SET equipped = 1 WHERE user_id = ? AND item_id = ?').run(req.user.id, req.params.itemId);
  res.json({ ok: true });
});

module.exports = router;
