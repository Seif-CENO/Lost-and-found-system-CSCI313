// storage.js - the connection between the website and the server.
// Every page uses these functions. They send requests to the server (REST API) with fetch(),
// and the server reads and saves the items in the SQLite database.
//
// IMPORTANT: asking a server takes time, so these functions are "async".
// When you call one, write  await  in front of it (inside an async function):
//     const items = await getItems();
//
// One item looks like this:
// { id: 1, name: 'Student ID Card', category: 'ID/Cards', description: '...', locationFound: 'Library',
//   status: 'available', recordedAt: '2026-11-22T08:30:00.000Z', recoveredAt: null }

const CATEGORIES = ['Electronics', 'ID/Cards', 'Books', 'Personal Items', 'Accessories', 'Other'];

// Sends one request to the server and gives back the answer.
// If the server says "no" (for example a 404), it throws an Error with the server's message.
async function request(url, method, body) {
  const options = { method: method || 'GET', headers: { 'Content-Type': 'application/json' } };
  if (body) options.body = JSON.stringify(body);

  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new Error('Cannot reach the server. Is it running? (open a terminal and type: npm start)');
  }

  const data = await response.json();
  if (!response.ok) {
    const problem = new Error(data.error);
    problem.status = response.status;
    throw problem;
  }
  return data;
}

// GET /api/items  ->  the list of ALL items (available and recovered).
function getItems() {
  return request('/api/items');
}

// GET /api/items/3  ->  one item, or null if there is no such item.
async function getItemById(id) {
  try {
    return await request('/api/items/' + id);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

// POST /api/items  ->  adds a new item. The server creates the ID, the status and the time.
function addItem(item) {
  return request('/api/items', 'POST', item);
}

// PUT /api/items/3  ->  changes the name, category, description and location of an item.
function updateItem(id, item) {
  return request('/api/items/' + id, 'PUT', item);
}

// Demo: loads the sample items again.
// Open the browser console (F12) and type  resetData()
async function resetData() {
  await request('/api/reset', 'POST');
  location.reload();
}
