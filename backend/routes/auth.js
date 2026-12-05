'use strict';

const express = require('express');
const bcrypt = require('bcrypt');

const userModel = require('../models/userModel');
const chatSessionModel = require('../models/chatSessionModel');
const { requireLogin, requirePermission } = require('../middleware/auth');
const { checkPasswordStrength } = require('../utils/passwordStrength');
const { catchAsync, sendError } = require('../utils/errors');

const router = express.Router();
const BCRYPT_COST = 12;
const USERNAME_RULE = /^[A-Za-z0-9_]{3,20}$/;
const MAX_PASSWORD_INPUT = 200;
const LOGIN_ERROR = 'invalid username or password';
const DUPLICATE_USERNAME = '23505';

let placeholderHash = null;

const placeholder = () => {
    if (!placeholderHash) placeholderHash = bcrypt.hash('not-a-real-password', BCRYPT_COST);
    return placeholderHash;
};

const credentialsOk = (username, password) => {
    if (typeof username !== 'string' || typeof password !== 'string') return false;
    if (username.trim() === '' || password === '') return false;
    return username.length <= 50 && password.length <= MAX_PASSWORD_INPUT;
};

const closeOpenChat = async (session) => {
    if (!session.chatSessionId) return;
    await chatSessionModel.endChatSession(session.chatSessionId);
};

const publicUsers = async (req, res) => {
    const records = await userModel.listUsers();
    const users = [];
    for (const record of records) {
        users.push({ username: record.username, role: record.role });
    }
    res.status(200).json({ users });
};

const whoAmI = async (req, res) => {
    const user = req.session.user;
    const permissions = await userModel.getUserPermissions(user.id);
    res.status(200).json({ ...user, permissions });
};

const logout = async (req, res) => {
    await closeOpenChat(req.session);
    req.session.destroy(() => {
        res.clearCookie('sid');
        res.status(200).json({ message: 'logged out' });
    });
};

const login = async (req, res, next) => {
    const { username, password } = req.body ?? {};
    if (!credentialsOk(username, password)) {
        return sendError(res, 400, 'username and password are required');
    }

    const account = await userModel.findUserByUsername(username.trim());
    const stored = account ? account.passwordHash : await placeholder();
    const matches = await bcrypt.compare(password, stored);
    if (!account || !matches) return sendError(res, 401, LOGIN_ERROR);

    await closeOpenChat(req.session);
    req.session.regenerate((err) => {
        if (err) return next(err);
        req.session.user = { id: account.id, username: account.username, role: account.role };
        res.status(200).json({ id: account.id, username: account.username, role: account.role });
    });
};

const signup = async (req, res) => {
    const body = req.body ?? {};
    const password = body.password;
    if (!credentialsOk(body.username, password)) {
        return sendError(res, 400, 'username and password are required');
    }

    const username = body.username.trim();
    if (!USERNAME_RULE.test(username)) {
        return sendError(res, 400, 'username must be 3 to 20 letters, digits or _');
    }

    const checked = checkPasswordStrength(password, username);
    if (checked.strength === 'weak') {
        return sendError(res, 400, 'password is too weak', { feedback: checked.feedback });
    }
    if (await userModel.findUserByUsername(username)) {
        return sendError(res, 409, 'username is already taken');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    try {
        const created = await userModel.createUser(username, passwordHash);
        res.status(201).json({ id: created.id, username: created.username, role: created.role });
    } catch (err) {
        if (err.code === DUPLICATE_USERNAME)
            return sendError(res, 409, 'username is already taken');
        throw err;
    }
};

const ratePassword = (req, res) => {
    const { password, username } = req.body ?? {};
    if (typeof password !== 'string' || password.length > MAX_PASSWORD_INPUT) {
        return sendError(res, 400, 'password is required');
    }
    res.status(200).json(checkPasswordStrength(password, username));
};

router.post('/password-strength', ratePassword);
router.post('/signup', catchAsync(signup));
router.post('/login', catchAsync(login));
router.post('/logout', requireLogin, catchAsync(logout));
router.get('/me', requireLogin, catchAsync(whoAmI));
router.get('/users', requireLogin, requirePermission('read_messages'), catchAsync(publicUsers));

module.exports = router;
