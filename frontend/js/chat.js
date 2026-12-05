'use strict';

const POLL_INTERVAL_MS = 3000;

const messagesBox = document.getElementById('messages');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const statusLabel = document.getElementById('status');
const currentUserLabel = document.getElementById('current-user');
const roleBadge = document.getElementById('role-badge');
const adminLink = document.getElementById('admin-link');
const logoutBtn = document.getElementById('logout-btn');

let me = null;
let lastId = 0;

const can = (permission) => me !== null && me.permissions.includes(permission);

const formatTime = (isoString) =>
    new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const showStatusError = (err) => {
    statusLabel.textContent = `Error: ${err.message}`;
};

const api = async (url, options = {}) => {
    const response = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
        window.location.href = 'index.html';
        throw new Error('please log in');
    }
    if (!response.ok) {
        throw new Error(data.error || `request failed (${response.status})`);
    }
    return data;
};

const isNearBottom = () =>
    messagesBox.scrollHeight - messagesBox.scrollTop - messagesBox.clientHeight < 80;

const deleteMessage = async (id, bubble) => {
    if (!confirm('Delete this message for everyone?')) return;
    try {
        await api(`/api/messages/${id}`, { method: 'DELETE' });
        bubble.remove();
    } catch (err) {
        showStatusError(err);
    }
};

const renderMessage = (message) => {
    const bubble = document.createElement('div');
    bubble.className = 'message';
    bubble.dataset.id = message.id;
    if (message.sender === me.username) bubble.classList.add('mine');

    const meta = document.createElement('div');
    meta.className = 'message-meta';

    const sender = document.createElement('span');
    sender.className = 'message-sender';
    sender.textContent = message.sender;

    const time = document.createElement('time');
    time.dateTime = message.sentAt;
    time.textContent = formatTime(message.sentAt);
    meta.append(sender, time);

    if (can('delete_any_message')) {
        const del = document.createElement('button');
        del.className = 'btn-delete';
        del.type = 'button';
        del.textContent = 'Delete';
        del.addEventListener('click', () => deleteMessage(message.id, bubble));
        meta.append(del);
    }

    const text = document.createElement('p');
    text.className = 'message-text';
    if (message.tampered) {
        text.textContent = 'This message could not be decrypted (it may have been changed).';
        bubble.classList.add('tampered');
    } else {
        text.textContent = message.text;
    }

    bubble.append(meta, text);
    messagesBox.appendChild(bubble);
    lastId = Math.max(lastId, message.id);
};

const loadNewMessages = async () => {
    try {
        const stickToBottom = isNearBottom();
        const data = await api(`/api/messages?after=${lastId}`);
        data.messages.forEach(renderMessage);
        if (data.count > 0 && stickToBottom) messagesBox.scrollTop = messagesBox.scrollHeight;
        statusLabel.textContent = 'Connected';
    } catch (err) {
        showStatusError(err);
    }
};

messageForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = messageInput.value.trim();
    if (text === '') return;

    try {
        await api('/api/messages', { method: 'POST', body: JSON.stringify({ text }) });
        messageInput.value = '';
        await loadNewMessages();
        messagesBox.scrollTop = messagesBox.scrollHeight;
    } catch (err) {
        showStatusError(err);
    }
});

logoutBtn.addEventListener('click', async () => {
    try {
        await api('/api/auth/logout', { method: 'POST' });
    } finally {
        window.location.href = 'index.html';
    }
});

const start = async () => {
    try {
        me = await api('/api/auth/me');
    } catch (err) {
        showStatusError(err);
        return;
    }

    currentUserLabel.textContent = me.username;
    roleBadge.textContent = me.role;
    roleBadge.classList.add(`role-${me.role}`);
    adminLink.hidden = !can('manage_users');

    if (!can('read_messages')) {
        statusLabel.textContent = 'You are not allowed to read messages';
        messageForm.hidden = true;
        return;
    }

    messageForm.hidden = !can('send_message');
    await loadNewMessages();
    messagesBox.scrollTop = messagesBox.scrollHeight;
    setInterval(loadNewMessages, POLL_INTERVAL_MS);
};

start();
