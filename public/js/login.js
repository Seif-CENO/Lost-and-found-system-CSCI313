// login.js - the Log In page.

document.getElementById('login-form').addEventListener('submit', async event => {
  event.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  if (email === '' || password === '') {
    showFormError('Please enter your email and password.');
    return;
  }

  try {
    await loginUser(email, password);
  } catch (error) {
    showFormError(error.message);
    return;
  }

  // If the user came from another page (like ?next=claim-item.html?id=3), send them there.
  const next = new URLSearchParams(location.search).get('next');
  location.href = next || 'index.html';
});
