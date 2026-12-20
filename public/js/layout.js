// layout.js - draws the top bar (logo, role-aware menu, search bar and account area) on every page.

function escapeHtml(text) {
  const box = document.createElement('div');
  box.textContent = text == null ? '' : String(text);
  return box.innerHTML;
}

function roleLabel(role) {
  if (role === 'admin') return 'Admin';
  if (role === 'doctor') return 'Doctor';
  if (role === 'staff') return 'Staff';
  return 'Student';
}

function drawNavbar() {
  const page = location.pathname.split('/').pop() || 'index.html';
  const user = getCurrentUser();

  function menuLink(file, text) {
    const active = page === file ? ' class="active"' : '';
    return '<a href="' + file + '"' + active + '>' + text + '</a>';
  }

  // Menu links depend on the account status (role).
  let links = menuLink('index.html', 'Home');
  if (user && user.role === 'admin') {
    links += menuLink('add-item.html', 'Add Item');
    links += menuLink('claims.html', 'Claims');
  } else if (user) {
    links += menuLink('my-claims.html', 'My Claims &amp; Emails');
  }
  if (user && ['admin', 'doctor', 'staff'].includes(user.role)) {
    links += menuLink('recovered.html', 'Recovered');
  }

  let options = '<option value="">All categories</option>';
  CATEGORIES.forEach(category => {
    options += '<option value="' + category + '">' + category + '</option>';
  });

  // Right side: logged-in user + role badge + Logout, or Login / Sign Up links.
  let accountHtml = '';
  if (user) {
    accountHtml =
      '<div class="user-box">' +
      '<span class="user-name">' + escapeHtml(user.name) + '</span>' +
      '<span class="role-pill">' + roleLabel(user.role) + '</span>' +
      '<button type="button" class="btn-logout" onclick="logoutUser()">Logout</button>' +
      '</div>';
  } else {
    accountHtml =
      '<nav class="menu">' +
      menuLink('login.html', 'Log In') +
      menuLink('register.html', 'Sign Up') +
      '</nav>';
  }

  document.getElementById('navbar').innerHTML = `
    <div class="container navbar-inner">
      <a href="index.html" class="brand">
        <img class="logo" src="images/nu-logo.png" alt="Nile University">
        <span class="brand-name">Nile University <small>Lost &amp; Found</small></span>
      </a>
      <nav class="menu">${links}</nav>
      <form class="search" action="search.html" method="get">
        <select name="category">${options}</select>
        <input name="q" placeholder="Search by ID, name, location or category">
        <button type="submit">Search</button>
      </form>
      ${accountHtml}
    </div>`;

  const logo = document.querySelector('.logo');
  logo.addEventListener('error', () => {
    logo.outerHTML = '<span class="logo-fallback">NU</span>';
  });
}

drawNavbar();

window.addEventListener('unhandledrejection', event => {
  const box = document.createElement('p');
  box.className = 'error';
  box.textContent = event.reason ? event.reason.message : 'Something went wrong.';
  document.querySelector('main').prepend(box);
});
