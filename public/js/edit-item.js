// edit-item.js - the "Edit Item" page: edit-item.html?id=3 (admin only).

async function setupEditPage() {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') {
    document.getElementById('edit-form').outerHTML =
      '<p class="error">Only an admin account can edit lost items. <a href="login.html">Log in as Admin</a>.</p>';
    return;
  }

  const id = new URLSearchParams(location.search).get('id');
  const item = await getItemById(id);

  if (!item) {
    document.getElementById('edit-form').outerHTML = '<p class="error">Item not found.</p>';
    return;
  }

  fillCategories(document.getElementById('category'), item.category);
  document.getElementById('name').value = item.name;
  document.getElementById('location').value = item.locationFound;
  document.getElementById('owner-id').value = item.ownerUniversityId || '';
  document.getElementById('require-national-id').checked = Boolean(item.requireNationalId);
  document.getElementById('description').value = item.description;

  document.getElementById('edit-form').addEventListener('submit', async event => {
    event.preventDefault();

    const itemName = document.getElementById('name').value.trim();
    const locationFound = document.getElementById('location').value.trim();
    if (itemName === '' || locationFound === '') {
      showFormError('Please fill in the item name and where it was found.');
      return;
    }

    try {
      await updateItem(item.id, {
        name: itemName,
        category: document.getElementById('category').value,
        description: document.getElementById('description').value.trim(),
        locationFound: locationFound,
        ownerUniversityId: document.getElementById('owner-id').value.trim(),
        requireNationalId: document.getElementById('require-national-id').checked,
      });
    } catch (error) {
      showFormError(error.message);
      return;
    }

    location.href = 'item.html?id=' + item.id;
  });
}

setupEditPage();
