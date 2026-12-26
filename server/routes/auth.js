const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken } = require('../middleware/auth');

const router = express.Router();

router.post('/register', (req, res) => {
  const { username, email, password } = req.body || {};
  if (!username || !email || !password) return res.status(400).json({ error: 'missing fields' });
  if (username.length < 3 || username.length > 20) return res.status(400).json({ error: 'username length' });
  if (password.length < 6) return res.status(400).json({ error: 'password too short' });
  const hash = bcrypt.hashSync(password, 10);
  try {
    const r = db.prepare('INSERT INTO users (username, email, password_hash, display_name) VALUES (?,?,?,?)')
      .run(username, email, hash, username);
    const user = db.prepare('SELECT id, username, email, display_name, bio, robux, created_at FROM users WHERE id = ?').get(r.lastInsertRowid);
    res.json({ user, token: signToken(user) });
  } catch (e) {
    if (String(e).includes('UNIQUE')) return res.status(409).json({ error: 'username or email taken' });
    res.status(500).json({ error: 'server error' });
  }
});

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(username, username);
  if (!user || !bcrypt.compareSync(password || '', user.password_hash)) {
    return res.status(401).json({ error: 'invalid credentials' });
  }
  const safe = { id: user.id, username: user.username, email: user.email, display_name: user.display_name, bio: user.bio, robux: user.robux, created_at: user.created_at };
  res.json({ user: safe, token: signToken(safe) });
});

module.exports = router;
