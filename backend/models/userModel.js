'use strict';

const db = require('../db/db');

const firstRow = async (sql, params) => {
    const rows = await db.rowsOf(sql, params);
    return rows[0] ?? null;
};

const updateUserRole = (userId, roleName) =>
    firstRow(
        `UPDATE users AS account
         SET role_id = role.id
         FROM roles AS role
         WHERE account.id = $1 AND role.name = $2
         RETURNING account.id, account.username, role.name AS role`,
        [userId, roleName],
    );

const listUsers = () =>
    db.rowsOf(
        `SELECT account.id,
                account.username,
                role.name AS role,
                account.created_at AS "createdAt"
         FROM users AS account
         JOIN roles AS role ON role.id = account.role_id
         ORDER BY account.username`,
    );

const getUserPermissions = async (userId) => {
    const rows = await db.rowsOf(
        `SELECT permission.name
         FROM users AS account
         JOIN role_permissions AS link ON link.role_id = account.role_id
         JOIN permissions AS permission ON permission.id = link.permission_id
         WHERE account.id = $1
         ORDER BY permission.name`,
        [userId],
    );
    const names = [];
    for (const row of rows) names.push(row.name);
    return names;
};

const createUser = (username, passwordHash) =>
    firstRow(
        `INSERT INTO users (username, password_hash, role_id)
         VALUES ($1, $2, (SELECT id FROM roles WHERE name = 'user'))
         RETURNING id, username, 'user' AS role`,
        [username, passwordHash],
    );

const findUserByUsername = (username) =>
    firstRow(
        `SELECT account.id,
                account.username,
                account.password_hash AS "passwordHash",
                role.name AS role
         FROM users AS account
         JOIN roles AS role ON role.id = account.role_id
         WHERE LOWER(account.username) = LOWER($1)`,
        [username],
    );

module.exports = {
    findUserByUsername,
    createUser,
    getUserPermissions,
    listUsers,
    updateUserRole,
};
