// unit.test.js - Unit tests for pure domain & validation logic (Chapter 8: Software Testing).
// Covers Equivalence Partitioning, Boundary Value Analysis (BVA), and Decision Table Testing
// directly against validators.js without starting an HTTP server or touching SQLite.

const { test } = require('node:test');
const assert = require('node:assert');
const {
  CATEGORIES,
  PUBLIC_ROLES,
  hashPassword,
  verifyPassword,
  validateItemInput,
  validateRegistrationInput,
  evaluateCheckingSystem,
} = require('../validators');

// ---------- 1. Password Hashing & Constant-Time Verification ----------

test('unit/password: hashPassword creates unique salted hashes and verifyPassword validates correctly', () => {
  const hashA = hashPassword('student123');
  const hashB = hashPassword('student123');

  assert.notStrictEqual(hashA, hashB, 'Two hashes of the same password must use distinct random salts');
  assert.strictEqual(verifyPassword('student123', hashA), true);
  assert.strictEqual(verifyPassword('student123', hashB), true);
  assert.strictEqual(verifyPassword('wrongpass', hashA), false);
  assert.strictEqual(verifyPassword('STUDENT123', hashA), false);
});

test('unit/password: verifyPassword safely returns false on malformed or empty stored hashes', () => {
  assert.strictEqual(verifyPassword('secret123', ''), false);
  assert.strictEqual(verifyPassword('secret123', null), false);
  assert.strictEqual(verifyPassword('secret123', 'missingcolon'), false);
  assert.strictEqual(verifyPassword('secret123', 'abcd:nothex!!'), false);
  assert.strictEqual(verifyPassword('secret123', 'abcd:1234'), false);
});

// ---------- 2. Item Validation: Boundary Value Analysis & Equivalence Partitioning ----------

test('unit/validateItemInput: trims whitespace and accepts valid item fields', () => {
  const res = validateItemInput({
    name: '  Scientific Calculator  ',
    category: 'Electronics',
    description: '  Casio fx-991ES  ',
    locationFound: '  Room E201  ',
    ownerUniversityId: '  241001234  ',
    requireNationalId: true,
  });

  assert.strictEqual(res.error, undefined);
  assert.strictEqual(res.item.name, 'Scientific Calculator');
  assert.strictEqual(res.item.description, 'Casio fx-991ES');
  assert.strictEqual(res.item.locationFound, 'Room E201');
  assert.strictEqual(res.item.ownerUniversityId, '241001234');
  assert.strictEqual(res.item.requireNationalId, 1);
});

test('unit/validateItemInput (BVA): enforces item name length boundaries (0, 1, 100, 101 chars)', () => {
  const base = { category: 'Books', locationFound: 'Library' };

  assert.ok(validateItemInput({ ...base, name: '' }).error, '0 chars must fail');
  assert.strictEqual(validateItemInput({ ...base, name: 'A' }).error, undefined, '1 char must pass');
  assert.strictEqual(validateItemInput({ ...base, name: 'A'.repeat(100) }).error, undefined, '100 chars must pass');
  assert.ok(validateItemInput({ ...base, name: 'A'.repeat(101) }).error, '101 chars must fail');
});

test('unit/validateItemInput (BVA): enforces ownerUniversityId length boundaries (0, 40, 41 chars)', () => {
  const base = { name: 'ID Card', category: 'ID/Cards', locationFound: 'Gate 1' };

  assert.strictEqual(validateItemInput({ ...base, ownerUniversityId: '' }).error, undefined, '0 chars (optional) must pass');
  assert.strictEqual(validateItemInput({ ...base, ownerUniversityId: 'X'.repeat(40) }).error, undefined, '40 chars must pass');
  assert.ok(validateItemInput({ ...base, ownerUniversityId: 'X'.repeat(41) }).error, '41 chars must fail');
});

test('unit/validateItemInput (EP): accepts every defined category and rejects unknown categories', () => {
  for (const cat of CATEGORIES) {
    const res = validateItemInput({ name: 'Sample', category: cat, locationFound: 'Hall A' });
    assert.strictEqual(res.error, undefined, 'Category should pass: ' + cat);
  }
  assert.ok(validateItemInput({ name: 'Sample', category: 'Vehicles', locationFound: 'Parking' }).error);
});

test('unit/validateItemInput: preserves existing ownerUniversityId and requireNationalId when omitted during edit', () => {
  const existing = { ownerUniversityId: 'DOC-102', requireNationalId: 1 };
  const res = validateItemInput({ name: 'Updated Name', category: 'Electronics', locationFound: 'Lab 2' }, existing);

  assert.strictEqual(res.error, undefined);
  assert.strictEqual(res.item.ownerUniversityId, 'DOC-102');
  assert.strictEqual(res.item.requireNationalId, 1);
});

// ---------- 3. Account Registration Validation: BVA & Role Partitioning ----------

test('unit/validateRegistrationInput: normalizes email and role and accepts all public roles', () => {
  for (const role of PUBLIC_ROLES) {
    const res = validateRegistrationInput({
      name: '  Mona Ali  ',
      email: '  Mona.Ali@NU.EDU.EG  ',
      password: 'password123',
      role: role.toUpperCase(),
      universityId: '  241007777  ',
    });
    assert.strictEqual(res.error, undefined);
    assert.strictEqual(res.account.name, 'Mona Ali');
    assert.strictEqual(res.account.email, 'mona.ali@nu.edu.eg');
    assert.strictEqual(res.account.role, role);
    assert.strictEqual(res.account.universityId, '241007777');
  }
});

test('unit/validateRegistrationInput (BVA): enforces password (5 vs 6), name (100 vs 101) and ID (40 vs 41) boundaries', () => {
  const valid = {
    name: 'Youssef Samir',
    email: 'youssef@nu.edu.eg',
    password: '123456',
    role: 'student',
    universityId: '241003333',
  };

  assert.strictEqual(validateRegistrationInput(valid).error, undefined, '6-char password must pass');
  assert.ok(validateRegistrationInput({ ...valid, password: '12345' }).error, '5-char password must fail');

  assert.strictEqual(validateRegistrationInput({ ...valid, name: 'N'.repeat(100) }).error, undefined, '100-char name must pass');
  assert.ok(validateRegistrationInput({ ...valid, name: 'N'.repeat(101) }).error, '101-char name must fail');

  assert.strictEqual(validateRegistrationInput({ ...valid, universityId: 'U'.repeat(40) }).error, undefined, '40-char ID must pass');
  assert.ok(validateRegistrationInput({ ...valid, universityId: 'U'.repeat(41) }).error, '41-char ID must fail');
});

test('unit/validateRegistrationInput: rejects invalid email formats and blocks admin role escalation', () => {
  const base = { name: 'Test User', password: 'secret123', role: 'student', universityId: '241004444' };

  assert.ok(validateRegistrationInput({ ...base, email: 'plainstring' }).error);
  assert.ok(validateRegistrationInput({ ...base, email: 'nodot@domain' }).error);
  assert.ok(validateRegistrationInput({ ...base, email: '@nu.edu.eg' }).error);
  assert.ok(validateRegistrationInput({ ...base, email: 'user@nu.' }).error);
  assert.ok(validateRegistrationInput({ ...base, email: 'valid@nu.edu.eg', role: 'admin' }).error);
});

// ---------- 4. Checking System Decision Table Testing ----------

test('unit/evaluateCheckingSystem (Decision Table): covers all 4 routing & ID-comparison branches', () => {
  const now = '2026-12-18T10:00:00.000Z';

  // Rule 1: Submitted directly to Admin Review -> always pending
  const adminRoute = evaluateCheckingSystem('admin', '241001234', '241001234', now);
  assert.strictEqual(adminRoute.submitTo, 'admin');
  assert.strictEqual(adminRoute.status, 'pending');
  assert.strictEqual(adminRoute.reviewedAt, null);

  // Rule 2: Checking System + matching ID (case-insensitive) -> approved immediately
  const matched = evaluateCheckingSystem('checking-system', 'DOC-102', '  doc-102 ', now);
  assert.strictEqual(matched.status, 'approved');
  assert.strictEqual(matched.checkedBy, 'Checking System');
  assert.strictEqual(matched.reviewedAt, now);

  // Rule 3: Checking System + mismatched ID -> rejected immediately
  const mismatched = evaluateCheckingSystem('checking-system', 'DOC-102', '241001234', now);
  assert.strictEqual(mismatched.status, 'rejected');
  assert.strictEqual(mismatched.checkedBy, 'Checking System');
  assert.strictEqual(mismatched.reviewedAt, now);

  // Rule 4: Checking System + item has no recorded Owner ID -> forwarded to Admin as pending
  const unlabelled = evaluateCheckingSystem('checking-system', '', '241001234', now);
  assert.strictEqual(unlabelled.status, 'pending');
  assert.strictEqual(unlabelled.checkedBy, '');
  assert.strictEqual(unlabelled.reviewedAt, null);
});
