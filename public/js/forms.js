// forms.js - helpers for the Add Item and Edit Item forms.

// Fills a <select> with the categories. `selected` = the category to pre-select (optional).
function fillCategories(select, selected) {
  select.innerHTML = CATEGORIES
    .map(category => '<option' + (category === selected ? ' selected' : '') + '>' + category + '</option>')
    .join('');
}

// Shows a red error message under the form.
function showFormError(message) {
  const box = document.getElementById('form-error');
  box.textContent = message;
  box.hidden = false;
}
