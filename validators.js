// validators.js - pure validation, password hashing, and Checking System functions.
// Keeping these rules in their own module makes server.js cleaner and allows fast unit testing.

const crypto = require('crypto');

const CATEGORIES = ['Electronics', 'ID/Cards', 'Books', 'Personal Items', 'Accessories', 'Other'];
const PUBLIC_ROLES = ['student', 'doctor', 'staff']; // roles available on the public Sign Up page

// Hashes a password with a random 16-byte salt using Node's built-in scrypt algorithm.
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return salt + ':' + hash;
}

// Verifies a plain-text password against a saved "salt:hash" string in constant time.
function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  try {
    const storedBuffer = Buffer.from(parts[1], 'hex');
    if (storedBuffer.length !== 64) return false;
    const hashBuffer = crypto.scryptSync(String(password || ''), parts[0], 64);
    return crypto.timingSafeEqual(hashBuffer, storedBuffer);
  } catch (e) {
    return false;
  }
}

// Validates and cleans the fields for adding or editing a lost item.
function validateItemInput(body, existing) {
  const input = body || {};
  const hasOwnerField = input.ownerUniversityId !== undefined;
  const hasNationalField = input.requireNationalId !== undefined;

  const item = {
    name: String(input.name || '').trim(),
    category: String(input.category || ''),
    description: String(input.description || '').trim(),
    locationFound: String(input.locationFound || '').trim(),
    ownerUniversityId: hasOwnerField
      ? String(input.ownerUniversityId || '').trim()
      : (existing ? existing.ownerUniversityId : ''),
    requireNationalId: hasNationalField
      ? (input.requireNationalId ? 1 : 0)
      : (existing ? existing.requireNationalId : 0),
  };

  if (item.name === '' || item.locationFound === '') {
    return { error: 'Please fill in the item name and where it was found.' };
  }
  if (item.name.length > 100) {
    return { error: 'The item name must be 100 characters or less.' };
  }
  if (item.ownerUniversityId.length > 40) {
    return { error: 'The Owner University ID must be 40 characters or less.' };
  }
  if (!CATEGORIES.includes(item.category)) {
    return { error: 'Please choose a category.' };
  }
  return { item };
}

// Validates and normalizes inputs for creating a new user account.
function validateRegistrationInput(body) {
  const input = body || {};
  const name = String(input.name || '').trim();
  const email = String(input.email || '').trim().toLowerCase();
  const password = String(input.password || '');
  const role = String(input.role || 'student').trim().toLowerCase();
  const universityId = String(input.universityId || '').trim();

  if (name === '' || email === '' || universityId === '') {
    return { error: 'Please fill in your name, email and University ID.' };
  }
  if (name.length > 100) {
    return { error: 'Name must be 100 characters or less.' };
  }
  if (!email.includes('@') || !email.includes('.') || email.startsWith('@') || email.endsWith('.')) {
    return { error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters.' };
  }
  if (!PUBLIC_ROLES.includes(role)) {
    return { error: 'Please choose Student, Doctor or Staff. Admin accounts are managed by the university.' };
  }
  if (universityId.length > 40) {
    return { error: 'University ID must be 40 characters or less.' };
  }

  return { account: { name, email, password, role, universityId } };
}

// Evaluates a claim through either the automatic Checking System or manual Admin Review.
function evaluateCheckingSystem(submitTo, itemOwnerUniversityId, userUniversityId, nowIso) {
  const target = submitTo === 'admin' ? 'admin' : 'checking-system';
  if (target === 'admin') {
    return {
      submitTo: 'admin',
      status: 'pending',
      checkedBy: '',
      reviewNote: 'Submitted to Registrar Admin for review.',
      reviewedAt: null,
    };
  }

  const itemOwnerId = String(itemOwnerUniversityId || '').trim().toLowerCase();
  const claimantId = String(userUniversityId || '').trim().toLowerCase();

  if (itemOwnerId !== '' && itemOwnerId === claimantId) {
    return {
      submitTo: 'checking-system',
      status: 'approved',
      checkedBy: 'Checking System',
      reviewNote: 'Passed Checking System: University ID matched the ID recorded on the item.',
      reviewedAt: nowIso,
    };
  }
  if (itemOwnerId !== '' && itemOwnerId !== claimantId) {
    return {
      submitTo: 'checking-system',
      status: 'rejected',
      checkedBy: 'Checking System',
      reviewNote: 'Checking System: your University ID did not match the ID on this item. If you think this is an error, submit to Admin Review.',
      reviewedAt: nowIso,
    };
  }
  return {
    submitTo: 'checking-system',
    status: 'pending',
    checkedBy: '',
    reviewNote: 'No University ID is written on this item — forwarded to an Admin for manual check.',
    reviewedAt: null,
  };
}

module.exports = {
  CATEGORIES,
  PUBLIC_ROLES,
  hashPassword,
  verifyPassword,
  validateItemInput,
  validateRegistrationInput,
  evaluateCheckingSystem,
};
