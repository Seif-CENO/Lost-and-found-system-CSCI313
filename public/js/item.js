// item.js - the details page of ONE item: item.html?id=3

async function showItem() {
  const id = new URLSearchParams(location.search).get('id'); // the number written after ?id=
  const item = await getItemById(id);
  const box = document.getElementById('item');

  if (!item) {
    box.innerHTML = '<p class="error">Item not found.</p>';
    return;
  }

  // The buttons: Edit is always shown. The second button depends on the status.
  let buttons = '<a class="btn btn-outline" href="edit-item.html?id=' + item.id + '">Edit</a>';
  if (item.status === 'available') {
    buttons += '<button class="btn" onclick="handleRecover(' + item.id + ')">Mark as Recovered</button>';
  } else {
    buttons += '<button class="btn btn-green" onclick="handleRestore(' + item.id + ')">Restore (undo recovery)</button>';
  }

  // The "Recovered" row is only shown for recovered items.
  let recoveredRow = '';
  if (item.status === 'recovered') {
    recoveredRow = '<dt>Recovered</dt><dd>' + formatDate(item.recoveredAt) + '</dd>';
  }

  box.innerHTML = `
    <h1>${esc(item.name)}</h1>
    <dl class="details">
      <dt>Item ID</dt><dd>${item.id}</dd>
      <dt>Availability status</dt><dd>${statusBadge(item.status)}</dd>
      <dt>Category</dt><dd>${esc(item.category)}</dd>
      <dt>Location found</dt><dd>${esc(item.locationFound)}</dd>
      <dt>Recorded</dt><dd>${formatDate(item.recordedAt)}</dd>
      ${recoveredRow}
      <dt>Description</dt><dd>${esc(item.description) || 'No description.'}</dd>
    </dl>
    <div class="actions">${buttons}</div>`;
}

async function handleRecover(id) {
  await markAsRecovered(id); // from recovery.js: the server changes the status
  await showItem(); // draw the page again: the status badge now says "Recovered"
}

async function handleRestore(id) {
  await undoRecovery(id); // from recovery.js
  await showItem(); // the status badge says "Available" again
}

showItem();
