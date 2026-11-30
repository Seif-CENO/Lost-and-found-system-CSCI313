// layout.js - draws the top bar (logo, menu and search bar) on every page.

function drawNavbar() {
  // the file name of this page, for example "add-item.html"
  const page = location.pathname.split('/').pop() || 'index.html';

  // one menu link; the link of the page we are on is highlighted
  function menuLink(file, text) {
    const active = page === file ? ' class="active"' : '';
    return '<a href="' + file + '"' + active + '>' + text + '</a>';
  }

  // the options of the category dropdown (CATEGORIES comes from storage.js)
  let options = '<option value="">All categories</option>';
  CATEGORIES.forEach(category => {
    options += '<option value="' + category + '">' + category + '</option>';
  });

  // The search form sends the user to search.html?q=...&category=...
  document.getElementById('navbar').innerHTML = `
    <div class="container navbar-inner">
      <a href="index.html" class="brand">
        <img class="logo" src="images/nu-logo.png" alt="Nile University">
        <span class="brand-name">Nile University <small>Lost &amp; Found</small></span>
      </a>
      <nav class="menu">
        ${menuLink('index.html', 'Home')}
        ${menuLink('add-item.html', 'Add Item')}
        ${menuLink('recovered.html', 'Recovered')}
      </nav>
      <form class="search" action="search.html" method="get">
        <select name="category">${options}</select>
        <input name="q" placeholder="Search by Item ID or category">
        <button type="submit">Search</button>
      </form>
    </div>`;

  // If the logo file is missing, show a simple "NU" box instead.
  const logo = document.querySelector('.logo');
  logo.addEventListener('error', () => {
    logo.outerHTML = '<span class="logo-fallback">NU</span>';
  });
}

drawNavbar();

// If a request to the server fails and the page does not handle the error itself,
// show the message at the top of the page (for example "Cannot reach the server").
window.addEventListener('unhandledrejection', event => {
  const box = document.createElement('p');
  box.className = 'error';
  box.textContent = event.reason.message;
  document.querySelector('main').prepend(box);
});
