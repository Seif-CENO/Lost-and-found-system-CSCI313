// api.test.js - basic tests of the REST API (Phase 1). Run them with:  npm test
// They use Node's built-in test runner, so there is nothing extra to install.
// Phase 2 will add more tests; these check that every core feature works.

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');

// Use a temporary database for the tests, never the real database.sqlite.
process.env.DB_FILE = path.join(os.tmpdir(), 'nu-lost-found-test-' + process.pid + '.sqlite');
const app = require('../server');

let server;
let base;

// Before the tests: start the server on any free port.
before(() => new Promise(resolve => {
  server = app.listen(0, () => {
    base = 'http://localhost:' + server.address().port;
    resolve();
  });
}));

// After the tests: stop the server.
after(() => {
  server.closeAllConnections();
  server.close();
});

// Sends a request to our API and gives back { status, data }.
async function call(url, method, body) {
  const options = { method: method || 'GET', headers: { 'Content-Type': 'application/json' } };
  if (body) options.body = JSON.stringify(body);
  const response = await fetch(base + url, options);
  return { status: response.status, data: await response.json() };
}

// How many items are available right now? (This is the Active Lost Items counter.)
async function countAvailable() {
  const { data } = await call('/api/items');
  return data.filter(item => item.status === 'available').length;
}

// Adds an item and gives it back.
async function addItem(name) {
  const { data } = await call('/api/items', 'POST', { name: name, category: 'Electronics', description: 'test', locationFound: 'Library' });
  return data;
}

test('the sample items are loaded: 9 items, 8 available and 1 recovered', async () => {
  const { status, data } = await call('/api/items');
  assert.strictEqual(status, 200);
  assert.strictEqual(data.length, 9);
  assert.strictEqual(data.filter(item => item.status === 'recovered').length, 1);
});

// ---------- Feature 1: add a lost item ----------

test('add item: the server creates the ID, the status "available" and the recorded time', async () => {
  const { status, data } = await call('/api/items', 'POST', { name: '  Umbrella ', category: 'Other', description: 'Red', locationFound: 'Gate 2' });
  assert.strictEqual(status, 201);
  assert.strictEqual(typeof data.id, 'number');
  assert.strictEqual(data.name, 'Umbrella'); // the spaces are removed
  assert.strictEqual(data.status, 'available');
  assert.strictEqual(data.recoveredAt, null);
  assert.ok(!isNaN(new Date(data.recordedAt)));
});

test('add item: the counter goes up by one', async () => {
  const before = await countAvailable();
  await addItem('Charger');
  assert.strictEqual(await countAvailable(), before + 1);
});

test('add item: a name with only spaces is rejected with a message', async () => {
  const before = await countAvailable();
  const { status, data } = await call('/api/items', 'POST', { name: '   ', category: 'Other', locationFound: 'Gate 2' });
  assert.strictEqual(status, 400);
  assert.ok(data.error);
  assert.strictEqual(await countAvailable(), before); // nothing was saved
});

test('add item: an unknown category is rejected', async () => {
  const { status } = await call('/api/items', 'POST', { name: 'Chair', category: 'Furniture', locationFound: 'Gate 2' });
  assert.strictEqual(status, 400);
});

test('add item: a name longer than 100 characters is rejected', async () => {
  const { status } = await call('/api/items', 'POST', { name: 'x'.repeat(101), category: 'Other', locationFound: 'Gate 2' });
  assert.strictEqual(status, 400);
});

// ---------- Feature 4: item details ----------

test('details: one item can be read by its ID, an unknown ID gives 404', async () => {
  const item = await addItem('Calculator');
  const found = await call('/api/items/' + item.id);
  assert.strictEqual(found.status, 200);
  assert.strictEqual(found.data.name, 'Calculator');
  assert.strictEqual((await call('/api/items/99999')).status, 404);
});

// ---------- Feature 2: mark as recovered ----------

test('recover: the status changes to "recovered" and the time is saved', async () => {
  const item = await addItem('Lab Coat');
  const { status, data } = await call('/api/items/' + item.id + '/recover', 'PATCH');
  assert.strictEqual(status, 200);
  assert.strictEqual(data.status, 'recovered');
  assert.ok(!isNaN(new Date(data.recoveredAt)));
});

test('recover: the item is kept (soft removal) and the counter goes down by one', async () => {
  const item = await addItem('Textbook');
  const before = await countAvailable();
  await call('/api/items/' + item.id + '/recover', 'PATCH');
  assert.strictEqual(await countAvailable(), before - 1);
  assert.strictEqual((await call('/api/items/' + item.id)).status, 200); // still in the database
});

test('recover: the same item cannot be recovered twice', async () => {
  const item = await addItem('Watch');
  await call('/api/items/' + item.id + '/recover', 'PATCH');
  assert.strictEqual((await call('/api/items/' + item.id + '/recover', 'PATCH')).status, 400);
});

// ---------- Feature 3: undo recovery ----------

test('undo: the item is available again, recoveredAt is empty and the counter goes up by one', async () => {
  const item = await addItem('Bottle');
  await call('/api/items/' + item.id + '/recover', 'PATCH');
  const before = await countAvailable();
  const { status, data } = await call('/api/items/' + item.id + '/restore', 'PATCH');
  assert.strictEqual(status, 200);
  assert.strictEqual(data.status, 'available');
  assert.strictEqual(data.recoveredAt, null);
  assert.strictEqual(await countAvailable(), before + 1);
});

test('undo: an item that is already available cannot be restored', async () => {
  const item = await addItem('Glasses');
  assert.strictEqual((await call('/api/items/' + item.id + '/restore', 'PATCH')).status, 400);
});

// ---------- Feature 5: edit an item ----------

test('edit: the fields change but the ID, the status and the recorded time stay the same', async () => {
  const item = await addItem('Keys');
  const { status, data } = await call('/api/items/' + item.id, 'PUT', { name: 'Car Keys', category: 'Other', description: 'New', locationFound: 'Parking' });
  assert.strictEqual(status, 200);
  assert.strictEqual(data.name, 'Car Keys');
  assert.strictEqual(data.category, 'Other');
  assert.strictEqual(data.id, item.id);
  assert.strictEqual(data.status, 'available');
  assert.strictEqual(data.recordedAt, item.recordedAt);
});

test('edit: a blank name is rejected and an unknown ID gives 404', async () => {
  const item = await addItem('Notebook');
  assert.strictEqual((await call('/api/items/' + item.id, 'PUT', { name: '', category: 'Books', locationFound: 'x' })).status, 400);
  assert.strictEqual((await call('/api/items/99999', 'PUT', { name: 'x', category: 'Books', locationFound: 'x' })).status, 404);
});
