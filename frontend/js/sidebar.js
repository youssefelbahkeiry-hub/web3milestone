'use strict';

const userList = document.getElementById('user-list');
const sidebar = document.querySelector('.sidebar');
const menuButton = document.getElementById('menu-btn');
const USERS_REFRESH_MS = 15000;

const loadUsers = async () => {
    try {
        const response = await fetch('/api/auth/users');
        if (!response.ok) return;
        const data = await response.json();
        const items = data.users.map((user) => {
            const item = document.createElement('li');
            item.className = 'user-item';

            const name = document.createElement('span');
            name.textContent = user.username;

            const badge = document.createElement('span');
            badge.className = `role-badge role-${user.role}`;
            badge.textContent = user.role;

            item.append(name, badge);
            return item;
        });
        userList.replaceChildren(...items);
    } catch (err) {}
};

menuButton.addEventListener('click', () => {
    const open = sidebar.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
});

loadUsers();
setInterval(loadUsers, USERS_REFRESH_MS);
