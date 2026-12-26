const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, 'coblox.db'));
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT,
  bio TEXT DEFAULT '',
  robux INTEGER DEFAULT 100,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  thumbnail TEXT DEFAULT '',
  place_file TEXT DEFAULT '',
  visits INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (owner_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS catalog_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  type TEXT NOT NULL,
  price INTEGER DEFAULT 0,
  asset_url TEXT DEFAULT '',
  thumbnail TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  equipped INTEGER DEFAULT 0,
  acquired_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (item_id) REFERENCES catalog_items(id),
  UNIQUE(user_id, item_id)
);

CREATE TABLE IF NOT EXISTS friends (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  friend_id INTEGER NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (friend_id) REFERENCES users(id),
  UNIQUE(user_id, friend_id)
);
`);

const count = db.prepare('SELECT COUNT(*) AS c FROM catalog_items').get().c;
if (count === 0) {
  const ins = db.prepare('INSERT INTO catalog_items (name, description, type, price, thumbnail) VALUES (?,?,?,?,?)');
  const seed = [
    ['Red Baseball Cap', 'Classic red cap', 'hat', 50, ''],
    ['Blue T-Shirt', 'Simple blue tee', 'shirt', 25, ''],
    ['Green Pants', 'Green trousers', 'pants', 30, ''],
    ['Cool Shades', 'Sunglasses', 'face', 40, ''],
    ['Golden Crown', 'Royal crown', 'hat', 500, ''],
    ['Dragon Wings', 'Back accessory', 'back', 250, ''],
    ['Striped Shirt', 'Red/white stripes', 'shirt', 35, ''],
    ['Black Sneakers', 'Shoes', 'shoes', 45, ''],
  ];
  db.exec('BEGIN');
  seed.forEach(s => ins.run(...s));
  db.exec('COMMIT');
}

// Seed demo user + sample places if empty. The demo account gets a random
// password and cannot be logged into; create a real account via /api/auth/register.
const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
if (userCount === 0) {
  const bcrypt = require('bcryptjs');
  const crypto = require('crypto');
  const hash = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);
  db.prepare('INSERT INTO users (username, email, password_hash, display_name, bio, robux) VALUES (?,?,?,?,?,?)')
    .run('roblox', 'roblox@coblox.local', hash, 'Roblox', 'Demo account', 1000);
}
const gameCount = db.prepare('SELECT COUNT(*) AS c FROM games').get().c;
if (gameCount === 0) {
  const uid = db.prepare('SELECT id FROM users WHERE username = ?').get('roblox').id;
  const ins = db.prepare('INSERT INTO games (owner_id, name, description, thumbnail, place_file, visits, likes) VALUES (?,?,?,?,?,?,?)');
  ins.run(uid, 'Flood Escape (2013)', 'Classic flood escape obby. Place file in places/.', '', 'places/Flood_Escape_2013.rbxl', 1200, 80);
  ins.run(uid, 'Natural Disaster Survival', 'Survive natural disasters. Place file in places/.', '', 'places/NaturalDisasterSurvival.rbxl', 3400, 210);
}

module.exports = db;
