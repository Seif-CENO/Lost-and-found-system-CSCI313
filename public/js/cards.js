// cards.js - small helpers that build the HTML of an item.
// Used by the home, search, recovered and details pages.

// Makes text safe to show inside HTML (a name like <b>hi</b> is shown as text, not as bold).
function esc(text) {
  const box = document.createElement('div');
  box.textContent = text;
  return box.innerHTML;
}

// Turns "2026-11-25T14:03:09.512Z" into a readable date and time.
function formatDate(isoText) {
  if (!isoText) return '';
  return new Date(isoText).toLocaleString();
}

// The green "Available" or the orange "Recovered" label.
function statusBadge(status) {
  if (status === 'available') return '<span class="badge badge-available">Available</span>';
  return '<span class="badge badge-recovered">Recovered</span>';
}

// One item as a card. Clicking the card opens item.html?id=...
// actionsHtml (optional) = buttons that are shown at the bottom of the card.
function createItemCard(item, actionsHtml) {
  return `
    <div class="card">
      <a class="card-link" href="item.html?id=${item.id}">
        <div class="card-top">
          <span class="item-id">ID: ${item.id}</span>
          ${statusBadge(item.status)}
        </div>
        <h3>${esc(item.name)}</h3>
        <p class="category">${esc(item.category)}</p>
        <p class="small">Found at: ${esc(item.locationFound)}</p>
        <p class="small">Recorded: ${formatDate(item.recordedAt)}</p>
      </a>
      ${actionsHtml ? '<div class="card-actions">' + actionsHtml + '</div>' : ''}
    </div>`;
}
