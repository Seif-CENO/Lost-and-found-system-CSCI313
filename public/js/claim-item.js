// claim-item.js - the Claim Form for an item: claim-item.html?id=3

async function setupClaimPage() {
  const id = new URLSearchParams(location.search).get('id');
  const user = getCurrentUser();
  const form = document.getElementById('claim-form');

  if (!user) {
    form.outerHTML =
      '<p class="error">Please <a href="login.html?next=' + encodeURIComponent('claim-item.html?id=' + (id || '')) + '">log in</a> first to submit a claim form.</p>';
    return;
  }

  if (user.role === 'admin') {
    form.outerHTML =
      '<p class="error">Admin accounts manage items and review claims on the <a href="claims.html">Claims page</a>. Log in with a Student, Doctor or Staff account to submit a claim.</p>';
    return;
  }

  const item = await getItemById(id);
  if (!item) {
    form.outerHTML = '<p class="error">Item not found.</p>';
    return;
  }
  if (item.status === 'recovered') {
    form.outerHTML = '<p class="error">This item has already been claimed and recovered.</p>';
    return;
  }

  // Show which item is being claimed and whether an ID is written on it.
  const idHint = item.hasOwnerId
    ? 'An ID is recorded on this item &mdash; the Checking System can verify your University ID immediately.'
    : 'No ID is written on this item &mdash; a Registrar Admin will verify your proof description.';

  document.getElementById('item-summary').innerHTML = `
    <div class="item-summary">
      <h2>Item #${item.id}: ${esc(item.name)}</h2>
      <p class="small">Category: <strong>${esc(item.category)}</strong> &bull; Found at: <strong>${esc(item.locationFound)}</strong></p>
      <p class="small">${idHint}</p>
    </div>`;

  document.getElementById('account-banner').innerHTML =
    'Claiming as <strong>' + esc(user.name) + '</strong> (' + roleLabel(user.role) + ') &bull; ' +
    'Pickup confirmation email will be sent to <strong>' + esc(user.email) + '</strong>.';

  // Pre-select the best verification path based on whether the item has an ID written on it.
  document.getElementById('submit-to').value = item.hasOwnerId ? 'checking-system' : 'admin';

  form.addEventListener('submit', async event => {
    event.preventDefault();

    const claimantUniversityId = document.getElementById('university-id').value.trim();
    const proofDescription = document.getElementById('proof').value.trim();
    const submitTo = document.getElementById('submit-to').value;

    if (claimantUniversityId === '' || proofDescription === '') {
      showFormError('Please fill in your University ID and proof description.');
      return;
    }

    try {
      await submitClaim(item.id, {
        claimantUniversityId: claimantUniversityId,
        proofDescription: proofDescription,
        submitTo: submitTo,
      });
    } catch (error) {
      showFormError(error.message);
      return;
    }

    location.href = 'my-claims.html?submitted=1';
  });
}

setupClaimPage();
