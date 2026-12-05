'use strict';

const db = require('../db/db');

const deleteMessage = async (messageId) => {
    const result = await db.query(
        `UPDATE messages
         SET deleted_at = NOW()
         WHERE id = $1 AND deleted_at IS NULL`,
        [messageId],
    );
    return result.rowCount > 0;
};

const getMessages = ({ afterId, limit }) =>
    db.rowsOf(
        `SELECT message.id,
                message.sent_at AS "sentAt",
                sender.username AS sender,
                message.encrypted_text AS "encryptedText",
                session.wrapped_key AS "wrappedKey"
         FROM messages AS message
         JOIN users AS sender ON sender.id = message.sender_id
         JOIN chat_sessions AS session ON session.id = message.chat_session_id
         WHERE message.id > $1 AND message.deleted_at IS NULL
         ORDER BY message.id ASC
         LIMIT $2`,
        [afterId, limit],
    );

const saveMessage = ({ chatSessionId, senderId, encryptedText }) =>
    db
        .rowsOf(
            `INSERT INTO messages (chat_session_id, sender_id, encrypted_text)
         VALUES ($1, $2, $3)
         RETURNING id, sent_at AS "sentAt"`,
            [chatSessionId, senderId, encryptedText],
        )
        .then((rows) => rows[0]);

module.exports = { saveMessage, getMessages, deleteMessage };
