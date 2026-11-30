// server.js - a very small web server.
//   1. It shows the website: every file in the "public" folder.
//   2. It answers the requests of the website (the REST API: /api/items ...) using the SQLite database.
//
// Start it with:  npm start      then open  http://localhost:3000

const path = require('path');
const express = require('express');
const Database = require('better-sqlite3');

const app = express();
const db = new Database(path.join(__dirname, 'database.sqlite')); // the database is this one file
const CATEGORIES = ['Electronics', 'ID/Cards', 'Books', 'Personal Items', 'Accessories', 'Other'];

// ======================= the database =======================

// One table called "items". It is only created if it does not exist yet.
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,  -- the Item ID: 1, 2, 3 ... (SQLite creates it)
    name          TEXT NOT NULL,
    category      TEXT NOT NULL,
    description   TEXT NOT NULL DEFAULT '',
    locationFound TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'available',  -- 'available' or 'recovered'
    recordedAt    TEXT NOT NULL,                      -- when the item was added
    recoveredAt   TEXT                                -- when it was recovered (empty until then)
  )
`);

// The sample Nile University items. They are added when the table is empty.
function addSampleItems() {
  const insert = db.prepare(
    'INSERT INTO items (name, category, description, locationFound, status, recordedAt, recoveredAt) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const samples = [
    ['Student ID Card', 'ID/Cards', 'Nile University card on a blue lanyard.', 'Main Building - Reception', 'available', '2026-11-22T08:30:00.000Z', null],
    ['Casio Calculator', 'Electronics', 'Black scientific calculator, initials M.K. on the back.', 'Engineering Building - Room E201', 'available', '2026-11-22T11:10:00.000Z', null],
    ['Phone Charger', 'Electronics', 'White USB-C charger with the cable attached.', 'Library - Second Floor', 'available', '2026-11-23T09:45:00.000Z', null],
    ['Lab Coat', 'Personal Items', 'White lab coat, size M.', 'Engineering Labs - Lab 3', 'available', '2026-11-23T13:20:00.000Z', null],
    ['Calculus Textbook', 'Books', 'Thomas Calculus with yellow highlights.', 'Cafeteria', 'available', '2026-11-24T10:05:00.000Z', null],
    ['Silver Watch', 'Accessories', 'Analog watch with a metal strap.', 'Sports Hall', 'available', '2026-11-24T15:40:00.000Z', null],
    ['Water Bottle', 'Personal Items', 'Black bottle with a Nile University sticker.', 'Lecture Hall B', 'available', '2026-11-25T08:15:00.000Z', null],
    ['Glasses', 'Accessories', 'Black-framed glasses in a grey case.', 'Lecture Hall A', 'available', '2026-11-25T12:30:00.000Z', null],
    ['Car Keys', 'Other', 'Two keys and a small football keychain.', 'Parking Lot B', 'recovered', '2026-11-20T09:00:00.000Z', '2026-11-21T14:00:00.000Z'],
  ];
  samples.forEach(sample => insert.run(...sample));
}
if (db.prepare('SELECT COUNT(*) AS n FROM items').get().n === 0) addSampleItems();

// Finds one item by its ID (returns undefined if there is none).
function findItem(id) {
  return db.prepare('SELECT * FROM items WHERE id = ?').get(id);
}

// Reads the item fields from the request and checks them. Gives back { item } or { error }.
function readItem(body) {
  const item = {
    name: String(body.name || '').trim(),
    category: String(body.category || ''),
    description: String(body.description || '').trim(),
    locationFound: String(body.locationFound || '').trim(),
  };
  if (item.name === '' || item.locationFound === '') return { error: 'Please fill in the item name and where it was found.' };
  if (!CATEGORIES.includes(item.category)) return { error: 'Please choose a category.' };
  return { item };
}

// ======================= the website =======================

app.use(express.json()); // lets us read the JSON that the website sends
app.use(express.static(path.join(__dirname, 'public'))); // shows the pages, styles and scripts

// ======================= start =======================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Lost & Found is running: open http://localhost:' + PORT));
