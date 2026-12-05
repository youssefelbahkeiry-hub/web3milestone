'use strict';

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const express = require('express');
const session = require('express-session');

const db = require('./db/db');
const authRoutes = require('./routes/auth');
const messagesRoutes = require('./routes/messages');
const adminRoutes = require('./routes/admin');

const REQUIRED = ['DB_NAME', 'DB_USER', 'DB_PASSWORD', 'SESSION_SECRET', 'MASTER_KEY'];

const assertSettings = () => {
    for (const name of REQUIRED) {
        if (process.env[name]) continue;
        console.error(`Missing ${name} in .env (copy .env.example to .env and fill it in)`);
        process.exit(1);
    }
};

const certificatePair = () => {
    const folder = path.join(__dirname, '..', 'certs');
    const keyFile = path.join(folder, 'key.pem');
    const certFile = path.join(folder, 'cert.pem');
    if (!fs.existsSync(keyFile) || !fs.existsSync(certFile)) return null;
    return { key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile) };
};

const buildApp = (secureCookie) => {
    const app = express();
    app.use(express.json({ limit: '10kb' }));
    app.use(
        session({
            name: 'sid',
            secret: process.env.SESSION_SECRET,
            resave: false,
            saveUninitialized: false,
            cookie: {
                httpOnly: true,
                sameSite: 'strict',
                secure: secureCookie,
                maxAge: 60 * 60 * 1000,
            },
        }),
    );
    app.use(express.static(path.join(__dirname, '..', 'frontend')));
    app.use('/api/auth', authRoutes);
    app.use('/api/messages', messagesRoutes);
    app.use('/api/admin', adminRoutes);
    app.use('/api', (req, res) => {
        res.status(404).json({ error: 'endpoint not found' });
    });
    app.use((err, req, res, next) => {
        if (err.type === 'entity.parse.failed') {
            return res.status(400).json({ error: 'invalid JSON body' });
        }
        if (err.status === 501) return res.status(501).json({ error: err.message });
        console.error(err);
        res.status(500).json({ error: 'internal server error' });
    });
    return app;
};

const listen = () => {
    assertSettings();
    const certs = certificatePair();
    const app = buildApp(Boolean(certs));
    const port = process.env.PORT || 3000;
    const server = certs ? https.createServer(certs, app) : http.createServer(app);
    server.listen(port, () => {
        const scheme = certs ? 'https' : 'http';
        console.log(`Server running at ${scheme}://localhost:${port}`);
        if (!certs) console.log('Tip: add certs/key.pem and certs/cert.pem to turn on HTTPS.');
        db.testConnection();
    });
};

listen();
