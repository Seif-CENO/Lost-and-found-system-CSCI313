// recovered.js - the list of recovered items. If an item was recovered by mistake, "Restore" puts it back.

async function showRecovered() {
  // Only the recovered items, the most recently recovered first.
  const allItems = await getItems();
  const items = allItems
    .filter(item => item.status === 'recovered')
    .sort((a, b) => new Date(b.recoveredAt) - new Date(a.recoveredAt));

  const list = document.getElementById('recovered-list');
  if (items.length === 0) {
    list.innerHTML = '<p>Nothing has been recovered yet.</p>';
    return;
  }
  list.innerHTML = items.map(item => createItemCard(item, restoreButton(item))).join('');
}

// The text "Recovered: date" and the "Restore" button shown under each card.
function restoreButton(item) {
  return '<span class="small">Recovered: ' + formatDate(item.recoveredAt) + '</span>' +
    '<button class="btn btn-green btn-small" onclick="handleRestore(' + item.id + ')">Restore</button>';
}

// Runs when the user presses "Restore".
async function handleRestore(id) {
  await undoRecovery(id); // from recovery.js
  await showRecovered(); // the item disappears from this list: it is available again
}

showRecovered();
