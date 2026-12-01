// recovery.js - asks the server to change the status of an item.
// An item is never deleted: "recovered" is only a status, so the history is kept and Undo is possible.

// PATCH /api/items/3/recover  ->  the server marks the item as recovered and saves the time.
function markAsRecovered(id) {
  return request('/api/items/' + id + '/recover', 'PATCH');
}

// PATCH /api/items/3/restore  ->  Undo: the server makes the item available again.
function undoRecovery(id) {
  return request('/api/items/' + id + '/restore', 'PATCH');
}
