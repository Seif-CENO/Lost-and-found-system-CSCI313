// claims.js - the Admin Claims Review page (admin only).

let currentFilter = 'all';

function claimStatusBadge(status) {
  if (status === 'approved') return '<span class="badge badge-available">Approved &amp; Emailed</span>';
  if (status === 'rejected') return '<span class="badge badge-rejected">Rejected</span>';
  return '<span class="badge badge-pending">Pending Admin Review</span>';
}

async function showClaims() {
  const user = getCurrentUser();
  const list = document.getElementById('claims-list');

  if (!user || user.role !== 'admin') {
    list.innerHTML = '<p class="error">Only an admin account can review claims. <a href="login.html?next=claims.html">Log in as Admin</a>.</p>';
    return;
  }

  const [allClaims, stats] = await Promise.all([
    getAllClaims(),
    getAdminStats().catch(() => null),
  ]);
  drawStatsBar(stats);
  drawFilterTabs(allClaims);

  const visible = currentFilter === 'all'
    ? allClaims
    : allClaims.filter(c => c.status === currentFilter);

  if (visible.length === 0) {
    list.innerHTML = '<p>No claims in this view.</p>';
    return;
  }

  list.innerHTML = visible.map(drawClaimCard).join('');
}

function drawStatsBar(stats) {
  const bar = document.getElementById('stats-bar');
  if (!bar) return;
  if (!stats) {
    bar.innerHTML = '';
    return;
  }
  const boxes = [
    ['Available Items', stats.availableItems],
    ['Recovered Items', stats.recoveredItems],
    ['Pending Claims', stats.pendingClaims],
    ['Pickup Emails Sent', stats.emailsSent],
  ];
  bar.innerHTML = boxes
    .map(([label, count]) => '<div class="stat-box"><strong>' + count + '</strong><span>' + label + '</span></div>')
    .join('');
}

function drawFilterTabs(allClaims) {
  const counts = {
    all: allClaims.length,
    pending: allClaims.filter(c => c.status === 'pending').length,
    approved: allClaims.filter(c => c.status === 'approved').length,
    rejected: allClaims.filter(c => c.status === 'rejected').length,
  };
  const labels = [
    ['all', 'All (' + counts.all + ')'],
    ['pending', 'Pending (' + counts.pending + ')'],
    ['approved', 'Approved (' + counts.approved + ')'],
    ['rejected', 'Rejected (' + counts.rejected + ')'],
  ];
  document.getElementById('filter-tabs').innerHTML = labels
    .map(([key, text]) =>
      '<button type="button" class="filter-tab' + (currentFilter === key ? ' active' : '') + '" onclick="setFilter(\'' + key + '\')">' + text + '</button>'
    )
    .join('');
}

function setFilter(filter) {
  currentFilter = filter;
  showClaims();
}

function drawClaimCard(claim) {
  let reviewControls = '';
  if (claim.status === 'pending') {
    const checkedAttr = claim.itemRequireNationalId ? ' checked' : '';
    reviewControls = `
      <div class="claim-review-box">
        <label class="checkbox-row">
          <input type="checkbox" id="nat-${claim.id}"${checkedAttr}>
          Require claimant to also bring their National ID to the Registrar Office
        </label>
        <input type="text" id="note-${claim.id}" placeholder="Optional admin note (included in claim record)">
        <div class="claim-review-actions">
          <button class="btn btn-green btn-small" onclick="handleApprove(${claim.id})">Approve &amp; Send Pickup Email</button>
          <button class="btn btn-danger btn-small" onclick="handleReject(${claim.id})">Reject</button>
        </div>
      </div>`;
  }

  return `
    <div class="claim-card">
      <div class="claim-top">
        <strong>Claim #${claim.id} &mdash; <a href="item.html?id=${claim.itemId}">Item #${claim.itemId}: ${esc(claim.itemName)}</a></strong>
        ${claimStatusBadge(claim.status)}
      </div>
      <div class="claim-meta">
        <div><strong>Claimant:</strong> ${esc(claim.userName)} (${roleLabel(claim.userRole)})</div>
        <div><strong>Email:</strong> ${esc(claim.userEmail)}</div>
        <div><strong>Submitted University ID:</strong> ${esc(claim.claimantUniversityId)}</div>
        <div><strong>Owner ID on Item:</strong> ${esc(claim.itemOwnerUniversityId) || 'None'}</div>
        <div><strong>Submitted:</strong> ${formatDate(claim.createdAt)}</div>
        <div><strong>Checked by:</strong> ${esc(claim.checkedBy) || 'Awaiting Admin'}</div>
      </div>
      <div class="claim-proof"><strong>Proof / Details:</strong> ${esc(claim.proofDescription)}</div>
      <p class="small"><strong>Note:</strong> ${esc(claim.reviewNote)}</p>
      ${reviewControls}
    </div>`;
}

async function handleApprove(claimId) {
  const requireNationalId = document.getElementById('nat-' + claimId).checked;
  const reviewNote = document.getElementById('note-' + claimId).value.trim();
  await approveClaim(claimId, { requireNationalId: requireNationalId, reviewNote: reviewNote });
  await showClaims();
}

async function handleReject(claimId) {
  const reviewNote = document.getElementById('note-' + claimId).value.trim();
  await rejectClaim(claimId, reviewNote);
  await showClaims();
}

showClaims();
