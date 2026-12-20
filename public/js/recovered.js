// recovered.js - the archive of recovered items (visible to Admin, Doctor and Staff accounts).
// Only an Admin account sees the "Restore" (undo) button.

async function showRecovered() {
  const user = getCurrentUser();
  const list = document.getElementById('recovered-list');

  if (!user) {
    list.className = '';
    list.innerHTML = '<p class="error">Please <a href="login.html?next=recovered.html">log in</a> with an Admin, Doctor or Staff account to view recovered items.</p>';
    return;
  }
  if (!['admin', 'doctor', 'staff'].includes(user.role)) {
    list.className = '';
    list.innerHTML = '<p class="error">Only Admin, Doctor and Staff accounts can view the recovered items archive. Check <a href="my-claims.html">My Claims &amp; Emails</a> for your own items.</p>';
    return;
  }

  if (user.role === 'admin') {
    document.getElementById('recovered-subtitle').textContent =
      'These items were given back to their owners. Recovered one by mistake? Press Restore.';
  } else {
    document.getElementById('recovered-subtitle').textContent =
      'Read-only archive for faculty and staff. Only an Admin can undo a recovery.';
  }

  const items = await getRecoveredItems();
  if (items.length === 0) {
    list.innerHTML = '<p>Nothing has been recovered yet.</p>';
    return;
  }
  list.innerHTML = items.map(item => createItemCard(item, cardFooter(item, user))).join('');
}

function cardFooter(item, user) {
  let html = '<span class="small">Recovered: ' + formatDate(item.recoveredAt) + '</span>';
  if (user.role === 'admin') {
    html += '<button class="btn btn-green btn-small" onclick="handleRestore(' + item.id + ')">Restore</button>';
  }
  return html;
}

async function handleRestore(id) {
  await undoRecovery(id);
  await showRecovered();
}

showRecovered();
