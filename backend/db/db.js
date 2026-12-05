'use strict';

const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

const query = (text, params = []) => pool.query(text, params);

const rowsOf = async (text, params) => {
    const result = await query(text, params);
    return result.rows;
};

const testConnection = async () => {
    try {
        const rows = await rowsOf('SELECT NOW() AS now');
        console.log('Connected to PostgreSQL at', rows[0].now);
    } catch (err) {
        console.error('Database connection failed:', err.message);
        console.error(
            'Check: PostgreSQL is running, the database exists, and your .env values are correct.',
        );
    }
};

module.exports = { query, rowsOf, testConnection, pool };
