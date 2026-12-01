// home.js - the home page: the Active Lost Items counter and the list of available items.

async function showHome() {
  // 1. Ask the server for all the items, keep only the available ones, newest first.
  const allItems = await getItems();
  const items = allItems
    .filter(item => item.status === 'available')
    .sort((a, b) => b.id - a.id);

  // 2. The counter is simply how many available items there are.
  // (We draw a new <span> each time, so the number "pops" when it changes.)
  document.getElementById('counter').innerHTML = '<span class="counter-number">' + items.length + '</span>';
  document.getElementById('counter-label').textContent = items.length === 1 ? 'Active Lost Item' : 'Active Lost Items';

  // 3. The list of cards.
  const list = document.getElementById('items-list');
  if (items.length === 0) {
    list.innerHTML = '<p>No active lost items.</p>';
    return;
  }
  list.innerHTML = items.map(item => createItemCard(item, recoverButton(item))).join('');
}

// The "Mark as Recovered" button shown under each card.
function recoverButton(item) {
  return '<button class="btn btn-small" onclick="handleRecover(' + item.id + ')">Mark as Recovered</button>';
}

// Runs when the user presses "Mark as Recovered".
async function handleRecover(id) {
  await markAsRecovered(id); // from recovery.js: the server changes the status
  await showUndoMessage(id); // "... was marked as recovered. Undo"
  await showHome(); // draw the list again: the counter goes down by one
}

// Shows the message with the Undo button.
async function showUndoMessage(id) {
  const item = await getItemById(id);
  document.getElementById('message').innerHTML =
    '<div class="notice">"' + esc(item.name) + '" was marked as recovered. ' +
    '<button onclick="handleUndo(' + id + ')">Undo</button></div>';
}

// Runs when the user presses "Undo".
async function handleUndo(id) {
  await undoRecovery(id); // from recovery.js
  document.getElementById('message').innerHTML = '';
  await showHome(); // the counter goes up by one again
}

showHome();
