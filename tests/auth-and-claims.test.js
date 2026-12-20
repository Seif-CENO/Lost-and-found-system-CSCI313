// auth-and-claims.test.js - tests for accounts, roles, login, item claim forms,
// the Checking System, Admin claim review, and Registrar Office pickup emails.

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');

process.env.DB_FILE = path.join(os.tmpdir(), 'nu-lost-found-claims-test-' + process.pid + '.sqlite');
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

// ---------- Accounts, Registration & Login ----------

test('register: creates a new student account, hashes the password and binds email + University ID', async () => {
  const res = await call('/api/auth/register', 'POST', {
    name: 'Omar Khaled',
    email: 'omar.khaled@nu.edu.eg',
    password: 'secret123',
    role: 'student',
    universityId: '241009999',
  });
  assert.strictEqual(res.status, 201);
  assert.ok(res.data.token);
  assert.strictEqual(res.data.user.email, 'omar.khaled@nu.edu.eg');
  assert.strictEqual(res.data.user.role, 'student');
  assert.strictEqual(res.data.user.universityId, '241009999');
  assert.strictEqual(res.data.user.passwordHash, undefined);

  const me = await call('/api/auth/me', 'GET', null, res.data.token);
  assert.strictEqual(me.status, 200);
  assert.strictEqual(me.data.name, 'Omar Khaled');
});

test('register: blocks self-registering as admin, duplicate email, duplicate University ID, and short passwords', async () => {
  const asAdmin = await call('/api/auth/register', 'POST', {
    name: 'Fake Admin',
    email: 'fakeadmin@nu.edu.eg',
    password: 'password123',
    role: 'admin',
    universityId: 'ADM-999',
  });
  assert.strictEqual(asAdmin.status, 400);

  const dupEmail = await call('/api/auth/register', 'POST', {
    name: 'Dup Email',
    email: 'student@nu.edu.eg',
    password: 'password123',
    role: 'student',
    universityId: '241008888',
  });
  assert.strictEqual(dupEmail.status, 400);

  const dupId = await call('/api/auth/register', 'POST', {
    name: 'Dup ID',
    email: 'unique@nu.edu.eg',
    password: 'password123',
    role: 'student',
    universityId: '241001234',
  });
  assert.strictEqual(dupId.status, 400);

  const shortPass = await call('/api/auth/register', 'POST', {
    name: 'Short Pass',
    email: 'short@nu.edu.eg',
    password: '123',
    role: 'doctor',
    universityId: 'DOC-777',
  });
  assert.strictEqual(shortPass.status, 400);
});

test('login & logout: rejects wrong password and invalidates token after logout', async () => {
  const bad = await call('/api/auth/login', 'POST', { email: 'student@nu.edu.eg', password: 'wrong' });
  assert.strictEqual(bad.status, 401);

  const token = await login('staff@nu.edu.eg', 'staff123');
  assert.strictEqual((await call('/api/auth/me', 'GET', null, token)).status, 200);

  await call('/api/auth/logout', 'POST', null, token);
  assert.strictEqual((await call('/api/auth/me', 'GET', null, token)).status, 401);
});

// ---------- Role Permissions & Owner ID Privacy ----------

test('privacy & roles: ownerUniversityId is hidden from public/students, and recovered archive is restricted to admin/doctor/staff', async () => {
  const adminToken = await login('admin@nu.edu.eg', 'admin123');
  const doctorToken = await login('doctor@nu.edu.eg', 'doctor123');
  const studentToken = await login('student@nu.edu.eg', 'student123');

  const publicItem = await call('/api/items/1');
  assert.strictEqual(publicItem.data.hasOwnerId, true);
  assert.strictEqual(publicItem.data.ownerUniversityId, undefined);

  const adminItem = await call('/api/items/1', 'GET', null, adminToken);
  assert.strictEqual(adminItem.data.ownerUniversityId, '241001234');

  // Recovered archive access by role
  assert.strictEqual((await call('/api/recovered-items')).status, 401);
  assert.strictEqual((await call('/api/recovered-items', 'GET', null, studentToken)).status, 403);
  assert.strictEqual((await call('/api/recovered-items', 'GET', null, doctorToken)).status, 200);
  assert.strictEqual((await call('/api/recovered-items', 'GET', null, adminToken)).status, 200);
});

// ---------- Checking System & Pickup Emails ----------

test('claims: rejects claim when submitted University ID does not match logged-in user account', async () => {
  const studentToken = await login('student@nu.edu.eg', 'student123');
  const res = await call('/api/items/1/claims', 'POST', {
    claimantUniversityId: '999999999',
    proofDescription: 'Blue lanyard',
    submitTo: 'checking-system',
  }, studentToken);
  assert.strictEqual(res.status, 400);
});

test('checking system match: approves matching ID, marks item recovered, and sends Registrar pickup email requiring University ID and National ID', async () => {
  const studentToken = await login('student@nu.edu.eg', 'student123');

  // Item #1 (Student ID Card) has ownerUniversityId = '241001234' and requireNationalId = 1
  const claimRes = await call('/api/items/1/claims', 'POST', {
    claimantUniversityId: '241001234',
    proofDescription: 'My NU Student ID card on a blue lanyard',
    submitTo: 'checking-system',
  }, studentToken);

  assert.strictEqual(claimRes.status, 201);
  assert.strictEqual(claimRes.data.status, 'approved');
  assert.strictEqual(claimRes.data.checkedBy, 'Checking System');
  assert.strictEqual(claimRes.data.emailSent, true);

  // Item #1 is now recovered
  const itemAfter = await call('/api/items/1');
  assert.strictEqual(itemAfter.data.status, 'recovered');

  // Student received the Registrar Office pickup email
  const emails = await call('/api/my-emails', 'GET', null, studentToken);
  assert.strictEqual(emails.status, 200);
  assert.strictEqual(emails.data.length, 1);
  assert.strictEqual(emails.data[0].toEmail, 'student@nu.edu.eg');
  assert.ok(emails.data[0].body.includes('Registrar Office'));
  assert.ok(emails.data[0].body.includes('241001234'));
  assert.ok(emails.data[0].body.includes('National ID (REQUIRED'));
});

test('checking system mismatch: rejects claim when University ID does not match the ID written on the item', async () => {
  const studentToken = await login('student@nu.edu.eg', 'student123');

  // Item #2 (Casio Calculator) belongs to DOC-102, not 241001234
  const claimRes = await call('/api/items/2/claims', 'POST', {
    claimantUniversityId: '241001234',
    proofDescription: 'Black calculator',
    submitTo: 'checking-system',
  }, studentToken);

  assert.strictEqual(claimRes.status, 201);
  assert.strictEqual(claimRes.data.status, 'rejected');
  assert.strictEqual((await call('/api/items/2')).data.status, 'available');
});

// ---------- Admin Claim Review & Pickup Emails ----------

test('admin review: approving a pending claim marks item recovered and sends pickup email; rejecting leaves item available', async () => {
  const adminToken = await login('admin@nu.edu.eg', 'admin123');
  const doctorToken = await login('doctor@nu.edu.eg', 'doctor123');
  const staffToken = await login('staff@nu.edu.eg', 'staff123');

  // Staff submits a claim for Item #3 (Phone Charger, no ID written on it) -> becomes pending
  const staffClaim = await call('/api/items/3/claims', 'POST', {
    claimantUniversityId: 'STF-205',
    proofDescription: 'Lost near the library desks',
    submitTo: 'admin',
  }, staffToken);
  assert.strictEqual(staffClaim.data.status, 'pending');

  // Admin rejects the staff claim -> item #3 stays available
  const rejected = await call('/api/claims/' + staffClaim.data.id + '/reject', 'PATCH', {
    reviewNote: 'Cable type did not match',
  }, adminToken);
  assert.strictEqual(rejected.status, 200);
  assert.strictEqual(rejected.data.status, 'rejected');
  assert.strictEqual((await call('/api/items/3')).data.status, 'available');

  // Doctor submits a valid claim for Item #3 -> Admin approves and requires National ID
  const doctorClaim = await call('/api/items/3/claims', 'POST', {
    claimantUniversityId: 'DOC-102',
    proofDescription: 'White USB-C charger left on 2nd floor table',
    submitTo: 'admin',
  }, doctorToken);
  assert.strictEqual(doctorClaim.data.status, 'pending');

  const approved = await call('/api/claims/' + doctorClaim.data.id + '/approve', 'PATCH', {
    requireNationalId: true,
    reviewNote: 'Verified description',
  }, adminToken);
  assert.strictEqual(approved.status, 200);
  assert.strictEqual(approved.data.status, 'approved');
  assert.strictEqual(approved.data.emailSent, true);
  assert.strictEqual((await call('/api/items/3')).data.status, 'recovered');

  // Doctor received the pickup email bound to doctor@nu.edu.eg
  const doctorEmails = await call('/api/my-emails', 'GET', null, doctorToken);
  assert.strictEqual(doctorEmails.data.length, 1);
  assert.strictEqual(doctorEmails.data[0].toEmail, 'doctor@nu.edu.eg');
  assert.ok(doctorEmails.data[0].body.includes('Registrar Office'));
  assert.ok(doctorEmails.data[0].body.includes('National ID (REQUIRED'));
});
