// register.js - the Create Account page.

document.getElementById('register-form').addEventListener('submit', async event => {
  event.preventDefault();

  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const role = document.getElementById('role').value;
  const universityId = document.getElementById('university-id').value.trim();
  const password = document.getElementById('password').value;

  if (name === '' || email === '' || universityId === '') {
    showFormError('Please fill in your name, email and University ID.');
    return;
  }
  if (password.length < 6) {
    showFormError('Password must be at least 6 characters.');
    return;
  }

  try {
    await registerUser({
      name: name,
      email: email,
      role: role,
      universityId: universityId,
      password: password,
    });
  } catch (error) {
    showFormError(error.message);
    return;
  }

  location.href = 'index.html';
});
