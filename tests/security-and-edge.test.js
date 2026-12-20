// security-and-edge.test.js - Integration, security, edge-case, health & stats API tests.
// Verifies SQL injection resistance, forged token rejection, competing claims resolution,
// boundary limits on claim forms, and the /api/health, /api/stats and /api/reset endpoints.

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');

process.env.DB_FILE = path.join(os.tmpdir(), 'nu-lost-found-security-test-' + process.pid + '.sqlite');
const app = require('../server');

let server;
let base;

before(() => new Promise(resolve => {
  server = app.listen(0, () => {
    base = 'http://localhost:' + server.address().port;
    resolve();
  });
}));

after(() => {
  server.closeAllConnections();
  server.close();
});

async function call(url, method, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const options = { method: method || 'GET', headers };
  if (body) options.body = JSON.stringify(body);
  const response = await fetch(base + url, options);
  return { status: response.status, data: await response.json() };
}

async function login(email, password) {
  const res = await call('/api/auth/login', 'POST', { email, password });
  assert.strictEqual(res.status, 200);
  return res.data.token;
}

// ---------- Health Check & Admin Stats ----------

test('health: GET /api/health returns 200 ok with timestamp for CI/CD and cloud probes', async () => {
  const res = await call('/api/health');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.status, 'ok');
  assert.strictEqual(res.data.service, 'nu-lost-found');
  assert.ok(!isNaN(new Date(res.data.timestamp)));
});

test('stats: GET /api/stats blocks guests (401) and students (403) and returns live counts for Admin', async () => {
  assert.strictEqual((await call('/api/stats')).status, 401);

  const studentToken = await login('student@nu.edu.eg', 'student123');
  assert.strictEqual((await call('/api/stats', 'GET', null, studentToken)).status, 403);

  const adminToken = await login('admin@nu.edu.eg', 'admin123');
  const stats = await call('/api/stats', 'GET', null, adminToken);
  assert.strictEqual(stats.status, 200);
  assert.strictEqual(stats.data.availableItems, 8);
  assert.strictEqual(stats.data.recoveredItems, 1);
  assert.strictEqual(stats.data.totalUsers, 4);
  assert.strictEqual(typeof stats.data.pendingClaims, 'number');
  assert.strictEqual(typeof stats.data.emailsSent, 'number');
});

// ---------- Security: SQL Injection & Forged Session Tokens ----------

test('security: SQL injection payloads in login and item fields cannot bypass auth or drop tables', async () => {
  const sqliLogin = await call('/api/auth/login', 'POST', {
    email: "' OR '1'='1' --",
    password: "' OR '1'='1' --",
  });
  assert.strictEqual(sqliLogin.status, 401);

  const adminToken = await login('admin@nu.edu.eg', 'admin123');
  const payload = "Key'); DROP TABLE items; --";
  const created = await call('/api/items', 'POST', {
    name: payload,
    category: 'Other',
    description: '<script>alert("xss")</script>',
    locationFound: 'Main Gate',
  }, adminToken);
  assert.strictEqual(created.status, 201);
  assert.strictEqual(created.data.name, payload);

  // Verify the items table is completely intact after the payload was stored
  const allItems = await call('/api/items');
  assert.strictEqual(allItems.status, 200);
  assert.ok(allItems.data.length >= 10);
});

test('security: forged or unknown Bearer session tokens are rejected with 401', async () => {
  const forged = 'forged-token-000000000000000000000000';
  assert.strictEqual((await call('/api/auth/me', 'GET', null, forged)).status, 401);
  assert.strictEqual((await call('/api/my-claims', 'GET', null, forged)).status, 401);
  assert.strictEqual((await call('/api/my-emails', 'GET', null, forged)).status, 401);
  assert.strictEqual((await call('/api/claims', 'GET', null, forged)).status, 401);
});

// ---------- Claim Edge Cases & Competing Claims Auto-Resolution ----------

test('claims edge cases: blocks admin from claiming (403), duplicate pending claims (400), >500 char proof (400), and recovered items (400)', async () => {
  const adminToken = await login('admin@nu.edu.eg', 'admin123');
  const studentToken = await login('student@nu.edu.eg', 'student123');

  // Admin accounts manage items directly and cannot submit personal claim forms
  const adminClaim = await call('/api/items/4/claims', 'POST', {
    claimantUniversityId: 'ADM-001',
    proofDescription: 'White lab coat',
    submitTo: 'admin',
  }, adminToken);
  assert.strictEqual(adminClaim.status, 403);

  // Proof description over 500 characters is rejected
  const tooLong = await call('/api/items/4/claims', 'POST', {
    claimantUniversityId: '241001234',
    proofDescription: 'P'.repeat(501),
    submitTo: 'admin',
  }, studentToken);
  assert.strictEqual(tooLong.status, 400);

  // Already-recovered item (#9 Car Keys) cannot be claimed
  const alreadyRecovered = await call('/api/items/9/claims', 'POST', {
    claimantUniversityId: '241001234',
    proofDescription: 'Football keychain',
    submitTo: 'admin',
  }, studentToken);
  assert.strictEqual(alreadyRecovered.status, 400);

  // Non-existent item returns 404
  const missingItem = await call('/api/items/99999/claims', 'POST', {
    claimantUniversityId: '241001234',
    proofDescription: 'Proof',
    submitTo: 'admin',
  }, studentToken);
  assert.strictEqual(missingItem.status, 404);

  // First pending claim on Item #4 succeeds, immediate duplicate pending claim from same user returns 400
  const firstClaim = await call('/api/items/4/claims', 'POST', {
    claimantUniversityId: '241001234',
    proofDescription: 'Size M coat with ink mark on left pocket',
    submitTo: 'admin',
  }, studentToken);
  assert.strictEqual(firstClaim.status, 201);
  assert.strictEqual(firstClaim.data.status, 'pending');

  const duplicateClaim = await call('/api/items/4/claims', 'POST', {
    claimantUniversityId: '241001234',
    proofDescription: 'Submitting again while pending',
    submitTo: 'admin',
  }, studentToken);
  assert.strictEqual(duplicateClaim.status, 400);
});

test('competing claims: approving one pending claim automatically rejects other pending claims for the same item', async () => {
  const adminToken = await login('admin@nu.edu.eg', 'admin123');
  const studentToken = await login('student@nu.edu.eg', 'student123');
  const staffToken = await login('staff@nu.edu.eg', 'staff123');

  // Both student and staff submit pending claims for Item #5 (Calculus Textbook)
  const c1 = await call('/api/items/5/claims', 'POST', {
    claimantUniversityId: '241001234',
    proofDescription: 'Highlighted Chapter 3 exercises',
    submitTo: 'admin',
  }, studentToken);
  const c2 = await call('/api/items/5/claims', 'POST', {
    claimantUniversityId: 'STF-205',
    proofDescription: 'Left in cafeteria',
    submitTo: 'admin',
  }, staffToken);
  assert.strictEqual(c1.data.status, 'pending');
  assert.strictEqual(c2.data.status, 'pending');

  // Admin approves student's claim c1
  const approveRes = await call('/api/claims/' + c1.data.id + '/approve', 'PATCH', {
    requireNationalId: false,
    reviewNote: 'Chapter 3 notes verified',
  }, adminToken);
  assert.strictEqual(approveRes.status, 200);
  assert.strictEqual(approveRes.data.status, 'approved');

  // Staff's competing claim c2 must now be automatically rejected, and re-approving fails with 400
  const allClaims = await call('/api/claims', 'GET', null, adminToken);
  const updatedC2 = allClaims.data.find(c => c.id === c2.data.id);
  assert.strictEqual(updatedC2.status, 'rejected');

  const doubleApprove = await call('/api/claims/' + c1.data.id + '/approve', 'PATCH', {}, adminToken);
  assert.strictEqual(doubleApprove.status, 400);
  assert.strictEqual((await call('/api/claims/99999/approve', 'PATCH', {}, adminToken)).status, 404);
  assert.strictEqual((await call('/api/claims/99999/reject', 'PATCH', {}, adminToken)).status, 404);
});

test('reset: POST /api/reset restores clean sample dataset (9 items, 4 accounts, 0 claims, 0 emails)', async () => {
  const resetRes = await call('/api/reset', 'POST');
  assert.strictEqual(resetRes.status, 200);

  const adminToken = await login('admin@nu.edu.eg', 'admin123');
  const stats = await call('/api/stats', 'GET', null, adminToken);
  assert.strictEqual(stats.data.availableItems, 8);
  assert.strictEqual(stats.data.recoveredItems, 1);
  assert.strictEqual(stats.data.totalUsers, 4);
  assert.strictEqual(stats.data.pendingClaims, 0);
  assert.strictEqual(stats.data.approvedClaims, 0);
  assert.strictEqual(stats.data.emailsSent, 0);
});
