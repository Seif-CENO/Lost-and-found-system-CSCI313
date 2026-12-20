// server.js - the Express web server and SQLite REST API.
//   1. Serves the website files from the "public" folder.
//   2. Manages user accounts & sessions (admin, student, doctor, staff).
//   3. Manages lost & recovered items with role-based permissions.
//
// Start it with:  npm start      then open  http://localhost:3000

const path = require('path');
const crypto = require('crypto');
const express = require('express');
const Database = require('better-sqlite3');

const app = express();
// The database is this one file. (The tests set DB_FILE to use a temporary database instead.)
const db = new Database(process.env.DB_FILE || path.join(__dirname, 'database.sqlite'));

const CATEGORIES = ['Electronics', 'ID/Cards', 'Books', 'Personal Items', 'Accessories', 'Other'];
const PUBLIC_ROLES = ['student', 'doctor', 'staff']; // roles available on the Sign Up page

// ======================= password helpers =======================

// Hashes a password with a random salt using Node's built-in crypto library.
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return salt + ':' + hash;
}

// Checks whether a plain password matches a saved "salt:hash" string.
function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  const hashBuffer = crypto.scryptSync(password, parts[0], 64);
  return crypto.timingSafeEqual(hashBuffer, Buffer.from(parts[1], 'hex'));
}

// ======================= the database =======================

// 1. Items table (created if missing, and upgraded safely if an older Phase 1 database exists).
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,  -- the Item ID: 1, 2, 3 ...
    name              TEXT NOT NULL,
    category          TEXT NOT NULL,
    description       TEXT NOT NULL DEFAULT '',
    locationFound     TEXT NOT NULL,
    ownerUniversityId TEXT NOT NULL DEFAULT '',           -- ID written on the item (for the Checking System)
    requireNationalId INTEGER NOT NULL DEFAULT 0,         -- 1 = user must also bring National ID at pickup
    status            TEXT NOT NULL DEFAULT 'available',  -- 'available' or 'recovered'
    recordedAt        TEXT NOT NULL,
    recoveredAt       TEXT
  )
`);

const itemColumns = db.pragma('table_info(items)').map(col => col.name);
if (!itemColumns.includes('ownerUniversityId')) {
  db.exec("ALTER TABLE items ADD COLUMN ownerUniversityId TEXT NOT NULL DEFAULT ''");
  db.prepare("UPDATE items SET ownerUniversityId = '241001234' WHERE id = 1 AND ownerUniversityId = ''").run();
  db.prepare("UPDATE items SET ownerUniversityId = 'DOC-102' WHERE id = 2 AND ownerUniversityId = ''").run();
}
if (!itemColumns.includes('requireNationalId')) {
  db.exec('ALTER TABLE items ADD COLUMN requireNationalId INTEGER NOT NULL DEFAULT 0');
  db.exec("UPDATE items SET requireNationalId = 1 WHERE category IN ('ID/Cards', 'Electronics')");
}

// 2. Users and sessions tables (accounts, roles and login tokens).
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT NOT NULL,
    email        TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL,
    role         TEXT NOT NULL DEFAULT 'student',  -- 'admin', 'student', 'doctor', 'staff'
    universityId TEXT NOT NULL UNIQUE,             -- e.g. 241001234, DOC-102, STF-205, ADM-001
    createdAt    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token     TEXT PRIMARY KEY,
    userId    INTEGER NOT NULL,
    createdAt TEXT NOT NULL
  );
`);

// Sample Nile University items (9 items: 8 available and 1 recovered).
function addSampleItems() {
  const insert = db.prepare(
    'INSERT INTO items (name, category, description, locationFound, ownerUniversityId, requireNationalId, status, recordedAt, recoveredAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const samples = [
    ['Student ID Card', 'ID/Cards', 'Nile University card on a blue lanyard.', 'Main Building - Reception', '241001234', 1, 'available', '2026-11-22T08:30:00.000Z', null],
    ['Casio Calculator', 'Electronics', 'Black scientific calculator, labeled on the back.', 'Engineering Building - Room E201', 'DOC-102', 1, 'available', '2026-11-22T11:10:00.000Z', null],
    ['Phone Charger', 'Electronics', 'White USB-C charger with the cable attached.', 'Library - Second Floor', '', 0, 'available', '2026-11-23T09:45:00.000Z', null],
    ['Lab Coat', 'Personal Items', 'White lab coat, size M.', 'Engineering Labs - Lab 3', '', 0, 'available', '2026-11-23T13:20:00.000Z', null],
    ['Calculus Textbook', 'Books', 'Thomas Calculus with yellow highlights.', 'Cafeteria', '', 0, 'available', '2026-11-24T10:05:00.000Z', null],
    ['Silver Watch', 'Accessories', 'Analog watch with a metal strap.', 'Sports Hall', '', 1, 'available', '2026-11-24T15:40:00.000Z', null],
    ['Water Bottle', 'Personal Items', 'Black bottle with a Nile University sticker.', 'Lecture Hall B', '', 0, 'available', '2026-11-25T08:15:00.000Z', null],
    ['Glasses', 'Accessories', 'Black-framed glasses in a grey case.', 'Lecture Hall A', '', 0, 'available', '2026-11-25T12:30:00.000Z', null],
    ['Car Keys', 'Other', 'Two keys and a small football keychain.', 'Parking Lot B', '', 1, 'recovered', '2026-11-20T09:00:00.000Z', '2026-11-21T14:00:00.000Z'],
  ];
  samples.forEach(sample => insert.run(...sample));
}

// Sample Nile University accounts for testing each role (admin, student, doctor, staff).
function addSampleUsers() {
  const insert = db.prepare(
    'INSERT INTO users (name, email, passwordHash, role, universityId, createdAt) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const now = '2026-11-20T08:00:00.000Z';
  const accounts = [
    ['Registrar Admin', 'admin@nu.edu.eg', hashPassword('admin123'), 'admin', 'ADM-001', now],
    ['Sara Mahmoud', 'student@nu.edu.eg', hashPassword('student123'), 'student', '241001234', now],
    ['Dr. Karim Adel', 'doctor@nu.edu.eg', hashPassword('doctor123'), 'doctor', 'DOC-102', now],
    ['Nadia Hassan', 'staff@nu.edu.eg', hashPassword('staff123'), 'staff', 'STF-205', now],
  ];
  accounts.forEach(acc => insert.run(...acc));
}

if (db.prepare('SELECT COUNT(*) AS n FROM items').get().n === 0) addSampleItems();
if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 0) addSampleUsers();

// ======================= helpers =======================

function safeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    universityId: user.universityId,
  };
}

function createSession(userId) {
  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO sessions (token, userId, createdAt) VALUES (?, ?, ?)').run(token, userId, new Date().toISOString());
  return token;
}

function findItem(id) {
  return db.prepare('SELECT * FROM items WHERE id = ?').get(id);
}

// Hides ownerUniversityId from non-admins so nobody can copy someone else's ID from the browser.
function formatItem(row, user) {
  if (!row) return null;
  const formatted = {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    locationFound: row.locationFound,
    hasOwnerId: Boolean(row.ownerUniversityId),
    requireNationalId: Boolean(row.requireNationalId),
    status: row.status,
    recordedAt: row.recordedAt,
    recoveredAt: row.recoveredAt,
  };
  if (user && user.role === 'admin') {
    formatted.ownerUniversityId = row.ownerUniversityId;
  }
  return formatted;
}

function readItem(body, existing) {
  const hasOwnerField = body.ownerUniversityId !== undefined;
  const hasNationalField = body.requireNationalId !== undefined;
  const item = {
    name: String(body.name || '').trim(),
    category: String(body.category || ''),
    description: String(body.description || '').trim(),
    locationFound: String(body.locationFound || '').trim(),
    ownerUniversityId: hasOwnerField
      ? String(body.ownerUniversityId || '').trim()
      : (existing ? existing.ownerUniversityId : ''),
    requireNationalId: hasNationalField
      ? (body.requireNationalId ? 1 : 0)
      : (existing ? existing.requireNationalId : 0),
  };
  if (item.name === '' || item.locationFound === '') return { error: 'Please fill in the item name and where it was found.' };
  if (item.name.length > 100) return { error: 'The item name must be 100 characters or less.' };
  if (item.ownerUniversityId.length > 40) return { error: 'The Owner University ID must be 40 characters or less.' };
  if (!CATEGORIES.includes(item.category)) return { error: 'Please choose a category.' };
  return { item };
}

// ======================= middleware =======================

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Reads "Authorization: Bearer <token>" if the browser sent a login token.
app.use((req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (token) {
    const user = db.prepare(`
      SELECT users.* FROM sessions
      JOIN users ON users.id = sessions.userId
      WHERE sessions.token = ?
    `).get(token);
    if (user) req.user = safeUser(user);
  }
  req.token = token;
  next();
});

function requireLogin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please log in to continue.' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please log in to continue.' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Only an admin account can perform this action.' });
  next();
}

// ======================= auth API =======================

// POST /api/auth/register  ->  create a student, doctor or staff account
app.post('/api/auth/register', (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const role = String(req.body.role || 'student').trim().toLowerCase();
  const universityId = String(req.body.universityId || '').trim();

  if (name === '' || email === '' || universityId === '') {
    return res.status(400).json({ error: 'Please fill in your name, email and University ID.' });
  }
  if (name.length > 100) return res.status(400).json({ error: 'Name must be 100 characters or less.' });
  if (!email.includes('@') || !email.includes('.')) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (!PUBLIC_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Please choose Student, Doctor or Staff. Admin accounts are managed by the university.' });
  }
  if (universityId.length > 40) return res.status(400).json({ error: 'University ID must be 40 characters or less.' });

  if (db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email)) {
    return res.status(400).json({ error: 'An account with this email already exists.' });
  }
  if (db.prepare('SELECT id FROM users WHERE LOWER(universityId) = LOWER(?)').get(universityId)) {
    return res.status(400).json({ error: 'An account with this University ID already exists.' });
  }

  const result = db
    .prepare('INSERT INTO users (name, email, passwordHash, role, universityId, createdAt) VALUES (?, ?, ?, ?, ?, ?)')
    .run(name, email, hashPassword(password), role, universityId, new Date().toISOString());

  const user = safeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid));
  const token = createSession(user.id);
  res.status(201).json({ token, user });
});

// POST /api/auth/login  ->  log in with email and password
app.post('/api/auth/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const token = createSession(user.id);
  res.json({ token, user: safeUser(user) });
});

// POST /api/auth/logout  ->  end the current session
app.post('/api/auth/logout', (req, res) => {
  if (req.token) db.prepare('DELETE FROM sessions WHERE token = ?').run(req.token);
  res.json({ message: 'Logged out' });
});

// GET /api/auth/me  ->  who is currently logged in
app.get('/api/auth/me', requireLogin, (req, res) => {
  res.json(req.user);
});

// ======================= items REST API =======================

// GET /api/items  ->  all items (ownerUniversityId is only included for admins)
app.get('/api/items', (req, res) => {
  const rows = db.prepare('SELECT * FROM items ORDER BY id').all();
  res.json(rows.map(row => formatItem(row, req.user)));
});

// GET /api/recovered-items  ->  recovered archive (accessible to admin, doctor and staff accounts)
app.get('/api/recovered-items', requireLogin, (req, res) => {
  if (!['admin', 'doctor', 'staff'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Only admin, doctor and staff accounts can view the recovered archive.' });
  }
  const rows = db.prepare("SELECT * FROM items WHERE status = 'recovered' ORDER BY recoveredAt DESC").all();
  res.json(rows.map(row => formatItem(row, req.user)));
});

// GET /api/items/3  ->  one item
app.get('/api/items/:id', (req, res) => {
  const item = findItem(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(formatItem(item, req.user));
});

// POST /api/items  ->  add a new lost item (admin only)
app.post('/api/items', requireAdmin, (req, res) => {
  const { item, error } = readItem(req.body);
  if (error) return res.status(400).json({ error });

  const result = db
    .prepare("INSERT INTO items (name, category, description, locationFound, ownerUniversityId, requireNationalId, status, recordedAt) VALUES (?, ?, ?, ?, ?, ?, 'available', ?)")
    .run(item.name, item.category, item.description, item.locationFound, item.ownerUniversityId, item.requireNationalId, new Date().toISOString());
  res.status(201).json(formatItem(findItem(result.lastInsertRowid), req.user));
});

// PUT /api/items/3  ->  edit an item (admin only; ID, status and times stay the same)
app.put('/api/items/:id', requireAdmin, (req, res) => {
  const existing = findItem(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Item not found' });
  const { item, error } = readItem(req.body, existing);
  if (error) return res.status(400).json({ error });

  db.prepare('UPDATE items SET name = ?, category = ?, description = ?, locationFound = ?, ownerUniversityId = ?, requireNationalId = ? WHERE id = ?')
    .run(item.name, item.category, item.description, item.locationFound, item.ownerUniversityId, item.requireNationalId, req.params.id);
  res.json(formatItem(findItem(req.params.id), req.user));
});

// PATCH /api/items/3/recover  ->  mark an item as recovered (admin only)
app.patch('/api/items/:id/recover', requireAdmin, (req, res) => {
  const item = findItem(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  if (item.status === 'recovered') return res.status(400).json({ error: 'This item is already recovered.' });

  db.prepare("UPDATE items SET status = 'recovered', recoveredAt = ? WHERE id = ?").run(new Date().toISOString(), item.id);
  res.json(formatItem(findItem(item.id), req.user));
});

// PATCH /api/items/3/restore  ->  undo a recovery (admin only)
app.patch('/api/items/:id/restore', requireAdmin, (req, res) => {
  const item = findItem(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  if (item.status === 'available') return res.status(400).json({ error: 'This item is already available.' });

  db.prepare("UPDATE items SET status = 'available', recoveredAt = NULL WHERE id = ?").run(item.id);
  res.json(formatItem(findItem(item.id), req.user));
});

// POST /api/reset  ->  for the demo: reset all tables back to the sample data
app.post('/api/reset', (req, res) => {
  db.exec(`
    DELETE FROM sessions;
    DELETE FROM items;
    DELETE FROM users;
    DELETE FROM sqlite_sequence WHERE name IN ('items', 'users');
  `);
  addSampleItems();
  addSampleUsers();
  res.json({ message: 'Sample items and accounts loaded' });
});

// ======================= start =======================

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, () => console.log('Lost & Found is running: open http://localhost:' + PORT));
}

module.exports = app;
