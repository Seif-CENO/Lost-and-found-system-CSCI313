// add-item.js - the "Add Lost Item" page.

fillCategories(document.getElementById('category')); // from forms.js

document.getElementById('add-form').addEventListener('submit', async event => {
  event.preventDefault(); // do not reload the page

  // 1. Read what the user typed (trim() removes spaces at the start and the end).
  const itemName = document.getElementById('name').value.trim();
  const category = document.getElementById('category').value;
  const locationFound = document.getElementById('location').value.trim();
  const description = document.getElementById('description').value.trim();

  // 2. Check it.
  if (itemName === '' || locationFound === '') {
    showFormError('Please fill in the item name and where it was found.');
    return;
  }

  // 3. Send the new item to the server. The server creates the ID, the status and the time.
  try {
    await addItem({ name: itemName, category: category, description: description, locationFound: locationFound });
  } catch (error) {
    showFormError(error.message); // for example: the server could not be reached
    return;
  }

  // 4. Go to the home page: the counter went up by one.
  location.href = 'index.html';
});
