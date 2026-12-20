// api.test.js - core REST API tests (items, counter, validation and admin role protection).
// Run all tests with:  npm test

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');

// Use a temporary database for the tests, never the real database.sqlite.
process.env.DB_FILE = path.join(os.tmpdir(), 'nu-lost-found-core-test-' + process.pid + '.sqlite');
const app = require('../server');

let server;
let base;
let adminToken;

before(async () => {
  await new Promise(resolve => {
    server = app.listen(0, () => {
      base = 'http://localhost:' + server.address().port;
      resolve();
    });
  });

  // Log in as the seeded admin account so admin-only item actions are authorized.
  const loginRes = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@nu.edu.eg', password: 'admin123' }),
  });
  const loginData = await loginRes.json();
  adminToken = loginData.token;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

// Sends a request to our API (as Admin by default, unless token === null or another token is passed).
async function call(url, method, body, token = adminToken) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const options = { method: method || 'GET', headers };
  if (body) options.body = JSON.stringify(body);
  const response = await fetch(base + url, options);
  return { status: response.status, data: await response.json() };
}

async function countAvailable() {
  const { data } = await call('/api/items', 'GET', null, null);
  return data.filter(item => item.status === 'available').length;
}

async function addItem(name) {
  const { data } = await call('/api/items', 'POST', {
    name: name,
    category: 'Electronics',
    description: 'test',
    locationFound: 'Library',
  });
  return data;
}

test('the sample items are loaded: 9 items, 8 available and 1 recovered', async () => {
  const { status, data } = await call('/api/items', 'GET', null, null);
  assert.strictEqual(status, 200);
  assert.strictEqual(data.length, 9);
  assert.strictEqual(data.filter(item => item.status === 'recovered').length, 1);
});

// ---------- Role protection on item management ----------

test('guests cannot add or undo-recover items (401)', async () => {
  const addRes = await call('/api/items', 'POST', { name: 'Bag', category: 'Other', locationFound: 'Gate 1' }, null);
  assert.strictEqual(addRes.status, 401);
  const restoreRes = await call('/api/items/9/restore', 'PATCH', null, null);
  assert.strictEqual(restoreRes.status, 401);
});

test('non-admin accounts cannot add items or undo recovery (403)', async () => {
  const studentLogin = await call('/api/auth/login', 'POST', { email: 'student@nu.edu.eg', password: 'student123' }, null);
  const studentToken = studentLogin.data.token;
  assert.strictEqual((await call('/api/items', 'POST', { name: 'Bag', category: 'Other', locationFound: 'Gate 1' }, studentToken)).status, 403);
  assert.strictEqual((await call('/api/items/9/restore', 'PATCH', null, studentToken)).status, 403);
});

// ---------- Feature: add a lost item ----------

test('add item: the server creates the ID, the status "available" and the recorded time', async () => {
  const { status, data } = await call('/api/items', 'POST', {
    name: '  Umbrella ',
    category: 'Other',
    description: 'Red',
    locationFound: 'Gate 2',
    ownerUniversityId: '241005555',
    requireNationalId: true,
  });
  assert.strictEqual(status, 201);
  assert.strictEqual(typeof data.id, 'number');
  assert.strictEqual(data.name, 'Umbrella');
  assert.strictEqual(data.ownerUniversityId, '241005555');
  assert.strictEqual(data.requireNationalId, true);
  assert.strictEqual(data.status, 'available');
  assert.strictEqual(data.recoveredAt, null);
  assert.ok(!isNaN(new Date(data.recordedAt)));
});

test('add item: the counter goes up by one', async () => {
  const beforeCount = await countAvailable();
  await addItem('Charger');
  assert.strictEqual(await countAvailable(), beforeCount + 1);
});

test('add item: a name with only spaces is rejected with a message', async () => {
  const beforeCount = await countAvailable();
  const { status, data } = await call('/api/items', 'POST', { name: '   ', category: 'Other', locationFound: 'Gate 2' });
  assert.strictEqual(status, 400);
  assert.ok(data.error);
  assert.strictEqual(await countAvailable(), beforeCount);
});

test('add item: an unknown category is rejected', async () => {
  const { status } = await call('/api/items', 'POST', { name: 'Chair', category: 'Furniture', locationFound: 'Gate 2' });
  assert.strictEqual(status, 400);
});

test('add item: a name longer than 100 characters is rejected', async () => {
  const { status } = await call('/api/items', 'POST', { name: 'x'.repeat(101), category: 'Other', locationFound: 'Gate 2' });
  assert.strictEqual(status, 400);
});

// ---------- Feature: item details ----------

test('details: one item can be read by its ID, an unknown ID gives 404', async () => {
  const item = await addItem('Calculator');
  const found = await call('/api/items/' + item.id, 'GET', null, null);
  assert.strictEqual(found.status, 200);
  assert.strictEqual(found.data.name, 'Calculator');
  assert.strictEqual((await call('/api/items/99999', 'GET', null, null)).status, 404);
});

// ---------- Feature: mark as recovered ----------

test('recover: the status changes to "recovered" and the time is saved', async () => {
  const item = await addItem('Lab Coat');
  const { status, data } = await call('/api/items/' + item.id + '/recover', 'PATCH');
  assert.strictEqual(status, 200);
  assert.strictEqual(data.status, 'recovered');
  assert.ok(!isNaN(new Date(data.recoveredAt)));
});

test('recover: the item is kept (soft removal) and the counter goes down by one', async () => {
  const item = await addItem('Textbook');
  const beforeCount = await countAvailable();
  await call('/api/items/' + item.id + '/recover', 'PATCH');
  assert.strictEqual(await countAvailable(), beforeCount - 1);
  assert.strictEqual((await call('/api/items/' + item.id)).status, 200);
});

test('recover: the same item cannot be recovered twice', async () => {
  const item = await addItem('Watch');
  await call('/api/items/' + item.id + '/recover', 'PATCH');
  assert.strictEqual((await call('/api/items/' + item.id + '/recover', 'PATCH')).status, 400);
});

// ---------- Feature: undo recovery ----------

test('undo: the item is available again, recoveredAt is empty and the counter goes up by one', async () => {
  const item = await addItem('Bottle');
  await call('/api/items/' + item.id + '/recover', 'PATCH');
  const beforeCount = await countAvailable();
  const { status, data } = await call('/api/items/' + item.id + '/restore', 'PATCH');
  assert.strictEqual(status, 200);
  assert.strictEqual(data.status, 'available');
  assert.strictEqual(data.recoveredAt, null);
  assert.strictEqual(await countAvailable(), beforeCount + 1);
});

test('undo: an item that is already available cannot be restored', async () => {
  const item = await addItem('Glasses');
  assert.strictEqual((await call('/api/items/' + item.id + '/restore', 'PATCH')).status, 400);
});

// ---------- Feature: edit an item ----------

test('edit: the fields change but the ID, the status and the recorded time stay the same', async () => {
  const item = await addItem('Keys');
  const { status, data } = await call('/api/items/' + item.id, 'PUT', {
    name: 'Car Keys',
    category: 'Other',
    description: 'New',
    locationFound: 'Parking',
  });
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
