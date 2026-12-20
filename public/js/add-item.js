// add-item.js - the "Add Lost Item" page (admin only).

function setupAddPage() {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') {
    document.getElementById('add-form').outerHTML =
      '<p class="error">Only an admin account can add a lost item. <a href="login.html?next=add-item.html">Log in as Admin</a>.</p>';
    return;
  }

  fillCategories(document.getElementById('category'));

  document.getElementById('add-form').addEventListener('submit', async event => {
    event.preventDefault();

    const itemName = document.getElementById('name').value.trim();
    const category = document.getElementById('category').value;
    const locationFound = document.getElementById('location').value.trim();
    const ownerUniversityId = document.getElementById('owner-id').value.trim();
    const requireNationalId = document.getElementById('require-national-id').checked;
    const description = document.getElementById('description').value.trim();

    if (itemName === '' || locationFound === '') {
      showFormError('Please fill in the item name and where it was found.');
      return;
    }

    try {
      await addItem({
        name: itemName,
        category: category,
        description: description,
        locationFound: locationFound,
        ownerUniversityId: ownerUniversityId,
        requireNationalId: requireNationalId,
      });
    } catch (error) {
      showFormError(error.message);
      return;
    }

    location.href = 'index.html';
  });
}

setupAddPage();
