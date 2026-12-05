'use strict';

const express = require('express');

const { requireLogin, requirePermission } = require('../middleware/auth');
const messageModel = require('../models/messageModel');
const chatSessionModel = require('../models/chatSessionModel');
const { parseId } = require('../utils/validate');
const {
    generateSessionKey,
    wrapKey,
    unwrapKey,
    encryptText,
    decryptText,
} = require('../utils/crypto');
const { catchAsync, sendError } = require('../utils/errors');

const router = express.Router();
const MAX_MESSAGE_LENGTH = 500;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

const keyFor = (wrappedKey, cache) => {
    if (!cache.has(wrappedKey)) cache.set(wrappedKey, unwrapKey(wrappedKey));
    return cache.get(wrappedKey);
};

const readStoredText = (row, cache) => {
    try {
        return decryptText(row.encryptedText, keyFor(row.wrappedKey, cache));
    } catch (err) {
        return null;
    }
};

const getOrCreateChatSession = async (req) => {
    const existingId = req.session.chatSessionId;
    const existingWrap = req.session.wrappedKey;
    if (existingId && existingWrap) {
        return { id: existingId, key: unwrapKey(existingWrap) };
    }

    const key = generateSessionKey();
    const wrappedKey = wrapKey(key);
    const id = await chatSessionModel.createChatSession(req.session.user.id, wrappedKey);
    req.session.chatSessionId = id;
    req.session.wrappedKey = wrappedKey;
    return { id, key };
};

const readHistory = async (req, res) => {
    const afterId = req.query.after === undefined ? 0 : Number(req.query.after);
    const limit = req.query.limit === undefined ? DEFAULT_LIMIT : Number(req.query.limit);
    if (!Number.isInteger(afterId) || afterId < 0) {
        return sendError(res, 400, 'after must be a whole number, 0 or more');
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
        return sendError(res, 400, `limit must be between 1 and ${MAX_LIMIT}`);
    }

    const rows = await messageModel.getMessages({ afterId, limit });
    const cache = new Map();
    const messages = [];
    for (const row of rows) {
        const text = readStoredText(row, cache);
        messages.push({
            id: row.id,
            sender: row.sender,
            text,
            tampered: text === null,
            sentAt: row.sentAt,
        });
    }
    res.status(200).json({ count: messages.length, messages });
};

const sendMessage = async (req, res) => {
    const raw = req.body ? req.body.text : undefined;
    if (typeof raw !== 'string' || raw.trim() === '')
        return sendError(res, 400, 'text is required');
    if (raw.length > MAX_MESSAGE_LENGTH) {
        return sendError(res, 400, `text must be at most ${MAX_MESSAGE_LENGTH} characters`);
    }

    const speaker = req.session.user;
    const chatSession = await getOrCreateChatSession(req);
    const text = raw.trim();
    const saved = await messageModel.saveMessage({
        chatSessionId: chatSession.id,
        senderId: speaker.id,
        encryptedText: encryptText(text, chatSession.key),
    });
    res.status(201).json({
        message: { id: saved.id, sender: speaker.username, text, sentAt: saved.sentAt },
    });
};

const removeMessage = async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return sendError(res, 400, 'id must be a positive whole number');
    const removed = await messageModel.deleteMessage(id);
    if (!removed) return sendError(res, 404, 'message not found');
    res.status(200).json({ deleted: id });
};

const endpoints = [
    { method: 'get', path: '/', permission: 'read_messages', handler: readHistory },
    { method: 'post', path: '/', permission: 'send_message', handler: sendMessage },
    { method: 'delete', path: '/:id', permission: 'delete_any_message', handler: removeMessage },
];

for (const endpoint of endpoints) {
    router[endpoint.method](
        endpoint.path,
        requireLogin,
        requirePermission(endpoint.permission),
        catchAsync(endpoint.handler),
    );
}

module.exports = router;
module.exports.getOrCreateChatSession = getOrCreateChatSession;
