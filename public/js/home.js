// home.js - the home page: the Active Lost Items counter and the list of available items.

async function showHome() {
  const user = getCurrentUser();

  // 1. Set the right-side button inside the top counter banner according to the user's role.
  const actionSpot = document.getElementById('counter-action');
  if (user && user.role === 'admin') {
    actionSpot.innerHTML = '<a href="add-item.html" class="btn btn-light">Add Lost Item</a>';
  } else if (user) {
    actionSpot.innerHTML = '<a href="my-claims.html" class="btn btn-light">My Claims &amp; Emails</a>';
  } else {
    actionSpot.innerHTML = '<a href="login.html" class="btn btn-light">Log In to Claim</a>';
  }

  // 2. Ask the server for all items, keep only the available ones, newest first.
  const allItems = await getItems();
  const items = allItems
    .filter(item => item.status === 'available')
    .sort((a, b) => b.id - a.id);

  // 3. Update the live counter.
  document.getElementById('counter').innerHTML = '<span class="counter-number">' + items.length + '</span>';
  document.getElementById('counter-label').textContent = items.length === 1 ? 'Active Lost Item' : 'Active Lost Items';

  // 4. Draw the list of cards.
  const list = document.getElementById('items-list');
  if (items.length === 0) {
    list.innerHTML = '<p>No active lost items.</p>';
    return;
  }
  list.innerHTML = items.map(item => createItemCard(item, cardButton(item, user))).join('');
}

// Admins see "Mark as Recovered"; students, doctors and staff see "Claim Item"; guests see "Log in to Claim".
function cardButton(item, user) {
  if (user && user.role === 'admin') {
    return '<button class="btn btn-small" onclick="handleRecover(' + item.id + ')">Mark as Recovered</button>';
  }
  if (user) {
    return '<a class="btn btn-small" href="claim-item.html?id=' + item.id + '">Claim Item</a>';
  }
  return '<a class="btn btn-outline btn-small" href="login.html?next=' + encodeURIComponent('claim-item.html?id=' + item.id) + '">Log in to Claim</a>';
}

async function handleRecover(id) {
  await markAsRecovered(id);
  await showUndoMessage(id);
  await showHome();
}

async function showUndoMessage(id) {
  const item = await getItemById(id);
  document.getElementById('message').innerHTML =
    '<div class="notice">"' + esc(item.name) + '" was marked as recovered. ' +
    '<button onclick="handleUndo(' + id + ')">Undo</button></div>';
}

async function handleUndo(id) {
  await undoRecovery(id);
  document.getElementById('message').innerHTML = '';
  await showHome();
}

showHome();
