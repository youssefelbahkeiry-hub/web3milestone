'use strict';

const express = require('express');

const { requireLogin, requirePermission } = require('../middleware/auth');
const userModel = require('../models/userModel');
const { parseId } = require('../utils/validate');
const { catchAsync, sendError } = require('../utils/errors');

const router = express.Router();
const ALLOWED_ROLES = ['user', 'moderator', 'admin'];

const listUsers = async (req, res) => {
    const users = await userModel.listUsers();
    res.status(200).json({ users });
};

const changeRole = async (req, res) => {
    const id = parseId(req.params.id);
    const role = req.body && req.body.role;
    if (id === null) return sendError(res, 400, 'id must be a positive whole number');
    if (!ALLOWED_ROLES.includes(role)) {
        return sendError(res, 400, `role must be one of: ${ALLOWED_ROLES.join(', ')}`);
    }
    if (id === req.session.user.id) return sendError(res, 400, 'you cannot change your own role');

    const user = await userModel.updateUserRole(id, role);
    if (!user) return sendError(res, 404, 'user not found');
    res.status(200).json({ user });
};

router.use(requireLogin, requirePermission('manage_users'));
router.get('/users', catchAsync(listUsers));
router.patch('/users/:id/role', catchAsync(changeRole));

module.exports = router;
