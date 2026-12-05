'use strict';

const db = require('../db/db');

const endChatSession = (sessionId) =>
    db.query(
        `UPDATE chat_sessions
         SET ended_at = NOW()
         WHERE id = $1 AND ended_at IS NULL`,
        [sessionId],
    );

const createChatSession = async (userId, wrappedKey) => {
    const rows = await db.rowsOf(
        `INSERT INTO chat_sessions (user_id, wrapped_key)
         VALUES ($1, $2)
         RETURNING id`,
        [userId, wrappedKey],
    );
    return rows[0].id;
};

module.exports = { createChatSession, endChatSession };
