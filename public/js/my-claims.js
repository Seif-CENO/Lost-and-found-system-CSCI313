// my-claims.js - shows the logged-in user's pickup emails and submitted claim forms.

function claimBadge(status) {
  if (status === 'approved') return '<span class="badge badge-available">Approved</span>';
  if (status === 'rejected') return '<span class="badge badge-rejected">Rejected</span>';
  return '<span class="badge badge-pending">Pending Admin Review</span>';
}

async function showMyClaimsAndEmails() {
  const user = getCurrentUser();
  const emailsBox = document.getElementById('emails-list');
  const claimsBox = document.getElementById('my-claims-list');

  if (!user) {
    emailsBox.innerHTML = '<p class="error">Please <a href="login.html?next=my-claims.html">log in</a> to view your claims and pickup emails.</p>';
    claimsBox.innerHTML = '';
    return;
  }

  document.getElementById('inbox-subtitle').innerHTML =
    'Logged in as <strong>' + esc(user.name) + '</strong> (' + roleLabel(user.role) + ', ID: <code>' + esc(user.universityId) + '</code>) &bull; ' +
    'Bound email: <strong>' + esc(user.email) + '</strong>';

  if (new URLSearchParams(location.search).get('submitted') === '1') {
    document.getElementById('submitted-banner').innerHTML =
      '<div class="notice-success">Your claim form was submitted! Check its verification result and any pickup email below.</div>';
  }

  const [emails, claims] = await Promise.all([getMyEmails(), getMyClaims()]);

  // 1. Pickup emails sent to this account's bound email address.
  if (emails.length === 0) {
    emailsBox.innerHTML = '<p class="small">No pickup emails yet. An email is sent here as soon as your claim passes the Checking System or is approved by an Admin.</p>';
  } else {
    emailsBox.innerHTML = emails.map(email => `
      <div class="email-card">
        <div class="email-header">
          <div class="email-subject">${esc(email.subject)}</div>
          <div><strong>From:</strong> registrar-lostfound@nu.edu.eg &bull; <strong>To:</strong> ${esc(email.toEmail)}</div>
          <div class="small">Sent: ${formatDate(email.sentAt)}</div>
        </div>
        <pre class="email-body">${esc(email.body)}</pre>
      </div>`
    ).join('');
  }

  // 2. Claim forms submitted by this user.
  if (claims.length === 0) {
    claimsBox.innerHTML = '<p class="small">You have not submitted any claim forms yet. Open an available item on the <a href="index.html">Home page</a> to claim it.</p>';
  } else {
    claimsBox.innerHTML = claims.map(claim => `
      <div class="my-claim-card">
        <div class="my-claim-top">
          <strong>Claim #${claim.id} &mdash; <a href="item.html?id=${claim.itemId}">Item #${claim.itemId}: ${esc(claim.itemName)}</a></strong>
          ${claimBadge(claim.status)}
        </div>
        <p class="small">Submitted: ${formatDate(claim.createdAt)} &bull; University ID provided: <strong>${esc(claim.claimantUniversityId)}</strong></p>
        <p class="small">Proof: ${esc(claim.proofDescription)}</p>
        <p class="small"><strong>Verification note:</strong> ${esc(claim.reviewNote)}</p>
      </div>`
    ).join('');
  }
}

showMyClaimsAndEmails();
