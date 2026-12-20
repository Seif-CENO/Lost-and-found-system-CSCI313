// storage.js - the connection between the website and the server (REST API) + saved login session.
// Every page uses these functions.

const CATEGORIES = ['Electronics', 'ID/Cards', 'Books', 'Personal Items', 'Accessories', 'Other'];
const AUTH_KEY = 'nu_lost_found_auth';

// ======================= saved login session (browser) =======================

function getAuth() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
  } catch (e) {
    return null;
  }
}

// Returns { id, name, email, role, universityId } or null if nobody is logged in.
function getCurrentUser() {
  const auth = getAuth();
  return auth ? auth.user : null;
}

function saveAuth(data) {
  localStorage.setItem(AUTH_KEY, JSON.stringify({ token: data.token, user: data.user }));
}

function clearAuth() {
  localStorage.removeItem(AUTH_KEY);
}

// ======================= HTTP helper =======================

// Sends one request to the server (with the login token if logged in) and returns the JSON answer.
async function request(url, method, body) {
  const headers = { 'Content-Type': 'application/json' };
  const auth = getAuth();
  if (auth && auth.token) {
    headers.Authorization = 'Bearer ' + auth.token;
  }

  const options = { method: method || 'GET', headers: headers };
  if (body) options.body = JSON.stringify(body);

  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new Error('Cannot reach the server. Is it running? (open a terminal and type: npm start)');
  }

  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && auth && url !== '/api/auth/login') {
      clearAuth();
    }
    const problem = new Error(data.error || 'Request failed');
    problem.status = response.status;
    throw problem;
  }
  return data;
}

// ======================= auth API =======================

async function registerUser(account) {
  const data = await request('/api/auth/register', 'POST', account);
  saveAuth(data);
  return data;
}

async function loginUser(email, password) {
  const data = await request('/api/auth/login', 'POST', { email: email, password: password });
  saveAuth(data);
  return data;
}

async function logoutUser() {
  try {
    await request('/api/auth/logout', 'POST');
  } catch (e) {
    // ignore if session already expired
  }
  clearAuth();
  location.href = 'index.html';
}

// ======================= items API =======================

function getItems() {
  return request('/api/items');
}

function getRecoveredItems() {
  return request('/api/recovered-items');
}

async function getItemById(id) {
  try {
    return await request('/api/items/' + id);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

function addItem(item) {
  return request('/api/items', 'POST', item);
}

function updateItem(id, item) {
  return request('/api/items/' + id, 'PUT', item);
}

// ======================= claims & pickup emails API =======================

function submitClaim(itemId, claim) {
  return request('/api/items/' + itemId + '/claims', 'POST', claim);
}

function getMyClaims() {
  return request('/api/my-claims');
}

function getMyEmails() {
  return request('/api/my-emails');
}

function getAllClaims() {
  return request('/api/claims');
}

function approveClaim(claimId, options) {
  return request('/api/claims/' + claimId + '/approve', 'PATCH', options || {});
}

function rejectClaim(claimId, reviewNote) {
  return request('/api/claims/' + claimId + '/reject', 'PATCH', { reviewNote: reviewNote || '' });
}

function getAdminStats() {
  return request('/api/stats');
}

// Demo: resets all sample items and sample accounts.
// Open the browser console (F12) and type  resetData()
async function resetData() {
  await request('/api/reset', 'POST');
  clearAuth();
  location.href = 'index.html';
}
