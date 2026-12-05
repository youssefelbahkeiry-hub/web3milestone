'use strict';

const loginForm = document.getElementById('login-form');
const formMessage = document.getElementById('form-message');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const showPassword = document.getElementById('show-password');
const submitButton = loginForm.querySelector('button[type=submit]');

const showMessage = (text, type) => {
    formMessage.textContent = text;
    formMessage.className = `form-message ${type}`;
};

showPassword.addEventListener('change', () => {
    passwordInput.type = showPassword.checked ? 'text' : 'password';
});

for (const input of [usernameInput, passwordInput]) {
    input.addEventListener('input', () => input.classList.remove('invalid'));
}

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showMessage('', '');

    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    usernameInput.classList.toggle('invalid', username === '');
    passwordInput.classList.toggle('invalid', password === '');

    if (username === '' || password === '') {
        showMessage('Please enter your username and password', 'error');
        return;
    }

    submitButton.disabled = true;
    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });
        const data = await response.json().catch(() => ({}));
        if (response.ok) {
            window.location.href = 'chat.html';
            return;
        }
        showMessage(data.error || 'Login failed', 'error');
    } catch (err) {
        showMessage('Cannot reach the server', 'error');
    } finally {
        submitButton.disabled = false;
    }
});
