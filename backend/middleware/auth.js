'use strict';

const userModel = require('../models/userModel');

const hasPermission = (granted, needed) => {
    if (!Array.isArray(granted)) return false;
    for (let index = 0; index < granted.length; index += 1) {
        if (granted[index] === needed) return true;
    }
    return false;
};

const requireLogin = (req, res, next) => {
    if (req.session && req.session.user) return next();
    res.status(401).json({ error: 'please log in first' });
};

const requirePermission = (needed) => async (req, res, next) => {
    try {
        const granted = await userModel.getUserPermissions(req.session.user.id);
        if (hasPermission(granted, needed)) return next();
        res.status(403).json({ error: 'you do not have permission to do this' });
    } catch (err) {
        next(err);
    }
};

module.exports = { requireLogin, hasPermission, requirePermission };
