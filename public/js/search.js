// search.js - the search results page: search.html?q=3&category=Electronics

async function showSearch() {
  // What did the user search for? (It is written in the address of the page.)
  const params = new URLSearchParams(location.search);
  const q = (params.get('q') || '').trim();
  const category = params.get('category') || '';

  // Keep the search bar filled in with the same words.
  document.querySelector('.search input').value = q;
  document.querySelector('.search select').value = category;

  // Ask the server for the items, start with the available ones, then keep only the ones that match.
  const allItems = await getItems();
  let results = allItems.filter(item => item.status === 'available');

  if (q !== '') {
    if (/^[0-9]+$/.test(q)) {
      // Only digits: search by Item ID.
      results = results.filter(item => item.id === Number(q));
    } else {
      // Text: search by item name, category, description or location found (case-insensitive).
      const word = q.toLowerCase();
      results = results.filter(item =>
        item.name.toLowerCase().includes(word) ||
        item.category.toLowerCase().includes(word) ||
        (item.description || '').toLowerCase().includes(word) ||
        item.locationFound.toLowerCase().includes(word)
      );
    }
  }
  if (category !== '') {
    results = results.filter(item => item.category === category); // the category tabs and dropdown
  }
  results.sort((a, b) => b.id - a.id);

  // The sentence at the top: "3 items found for "electronics" in category Books"
  let summary = results.length + (results.length === 1 ? ' available item' : ' available items') + ' found';
  if (q !== '') summary += ' for "' + esc(q) + '"';
  if (category !== '') summary += ' in category <strong>' + esc(category) + '</strong>';
  document.getElementById('summary').innerHTML = summary;

  // The category tabs. Each tab is a link to the same search with another category.
  const tabs = ['All', ...CATEGORIES].map(tab => {
    const value = tab === 'All' ? '' : tab;
    const link = 'search.html?q=' + encodeURIComponent(q) + '&category=' + encodeURIComponent(value);
    const active = value === category ? ' tab-active' : '';
    return '<a class="tab' + active + '" href="' + link + '">' + tab + '</a>';
  });
  document.getElementById('tabs').innerHTML = tabs.join('');

  // The results as cards.
  const list = document.getElementById('results');
  if (results.length === 0) {
    list.innerHTML = '<p>No items found. Try an Item ID (like 3), an item name (like Calculator), a location (like Library), or a category.</p>';
    return;
  }
  list.innerHTML = results.map(item => createItemCard(item)).join('');
}

showSearch();
