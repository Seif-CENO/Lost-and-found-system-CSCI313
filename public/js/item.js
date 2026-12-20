// item.js - the details page of ONE item: item.html?id=3

async function showItem() {
  const id = new URLSearchParams(location.search).get('id');
  const item = await getItemById(id);
  const user = getCurrentUser();
  const box = document.getElementById('item');

  if (!item) {
    box.innerHTML = '<p class="error">Item not found.</p>';
    return;
  }

  // Action buttons depend on who is logged in and the item's status.
  let buttons = '';
  if (user && user.role === 'admin') {
    buttons = '<a class="btn btn-outline" href="edit-item.html?id=' + item.id + '">Edit</a>';
    if (item.status === 'available') {
      buttons += '<button class="btn" onclick="handleRecover(' + item.id + ')">Mark as Recovered</button>';
    } else {
      buttons += '<button class="btn btn-green" onclick="handleRestore(' + item.id + ')">Restore (undo recovery)</button>';
    }
  } else if (item.status === 'available') {
    if (user) {
      buttons = '<a class="btn" href="claim-item.html?id=' + item.id + '">Claim This Item</a>';
    } else {
      buttons = '<a class="btn" href="login.html?next=' + encodeURIComponent('claim-item.html?id=' + item.id) + '">Log In to Claim This Item</a>';
    }
  }

  let recoveredRow = '';
  if (item.status === 'recovered') {
    recoveredRow = '<dt>Recovered</dt><dd>' + formatDate(item.recoveredAt) + '</dd>';
  }

  let adminOwnerRow = '';
  if (user && user.role === 'admin') {
    adminOwnerRow = '<dt>Owner ID on item (Admin)</dt><dd>' + (esc(item.ownerUniversityId) || 'None recorded') + '</dd>';
  }

  const checkMethod = item.hasOwnerId
    ? 'Automatic Checking System (University ID recorded on item)'
    : 'Registrar Admin Review (no ID written on item)';
  const pickupDocs = item.requireNationalId
    ? 'University ID + National ID at the Registrar Office'
    : 'University ID at the Registrar Office';

  box.innerHTML = `
    <h1>${esc(item.name)}</h1>
    <dl class="details">
      <dt>Item ID</dt><dd>${item.id}</dd>
      <dt>Availability status</dt><dd>${statusBadge(item.status)}</dd>
      <dt>Category</dt><dd>${esc(item.category)}</dd>
      <dt>Location found</dt><dd>${esc(item.locationFound)}</dd>
      <dt>Recorded</dt><dd>${formatDate(item.recordedAt)}</dd>
      ${recoveredRow}
      ${adminOwnerRow}
      <dt>Verification method</dt><dd>${checkMethod}</dd>
      <dt>Pickup requirement</dt><dd>${pickupDocs}</dd>
      <dt>Description</dt><dd>${esc(item.description) || 'No description.'}</dd>
    </dl>
    ${buttons ? '<div class="actions">' + buttons + '</div>' : ''}`;
}

async function handleRecover(id) {
  await markAsRecovered(id);
  await showItem();
}

async function handleRestore(id) {
  await undoRecovery(id);
  await showItem();
}

showItem();
