// edit-item.js - the "Edit Item" page: edit-item.html?id=3

async function setupEditPage() {
  const id = new URLSearchParams(location.search).get('id');
  const item = await getItemById(id);

  if (!item) {
    document.getElementById('edit-form').outerHTML = '<p class="error">Item not found.</p>';
    return;
  }

  // Fill the form with the current values.
  fillCategories(document.getElementById('category'), item.category); // from forms.js
  document.getElementById('name').value = item.name;
  document.getElementById('location').value = item.locationFound;
  document.getElementById('description').value = item.description;

  document.getElementById('edit-form').addEventListener('submit', async event => {
    event.preventDefault();

    const itemName = document.getElementById('name').value.trim();
    const locationFound = document.getElementById('location').value.trim();
    if (itemName === '' || locationFound === '') {
      showFormError('Please fill in the item name and where it was found.');
      return;
    }

    // Send the changes to the server. The ID, the status and the times stay the same.
    try {
      await updateItem(item.id, {
        name: itemName,
        category: document.getElementById('category').value,
        description: document.getElementById('description').value.trim(),
        locationFound: locationFound,
      });
    } catch (error) {
      showFormError(error.message);
      return;
    }

    location.href = 'item.html?id=' + item.id; // back to the details page
  });
}

setupEditPage();
