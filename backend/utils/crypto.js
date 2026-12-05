'use strict';

const { createCipheriv, createDecipheriv, randomBytes } = require('crypto');

const AES_GCM = 'aes-256-gcm';
const KEY_LENGTH = 32;
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

const loadMasterKey = () => {
    const hex = process.env.MASTER_KEY || '';
    if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
        throw new Error('MASTER_KEY in .env must be exactly 64 hex characters');
    }
    return Buffer.from(hex, 'hex');
};

const splitPacked = (packed) => {
    const pieces = String(packed).split(':');
    if (pieces.length !== 3) {
        throw new Error('encrypted text must have the form iv:tag:ciphertext');
    }
    const iv = Buffer.from(pieces[0], 'hex');
    const tag = Buffer.from(pieces[1], 'hex');
    const body = Buffer.from(pieces[2], 'hex');
    if (iv.length !== IV_LENGTH || tag.length !== TAG_LENGTH) {
        throw new Error('encrypted text has a wrong IV or tag length');
    }
    return { iv, tag, body };
};

const joinPacked = (iv, tag, body) =>
    [iv.toString('hex'), tag.toString('hex'), body.toString('hex')].join(':');

const decryptText = (packed, key) => {
    const { iv, tag, body } = splitPacked(packed);
    const decipher = createDecipheriv(AES_GCM, key, iv, { authTagLength: TAG_LENGTH });
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(body), decipher.final()]);
    return plain.toString('utf8');
};

const encryptText = (plainText, key) => {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(AES_GCM, key, iv, { authTagLength: TAG_LENGTH });
    const body = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    return joinPacked(iv, cipher.getAuthTag(), body);
};

const generateSessionKey = () => randomBytes(KEY_LENGTH);

const wrapKey = (sessionKey) => encryptText(sessionKey.toString('hex'), loadMasterKey());

const unwrapKey = (wrappedKey) => Buffer.from(decryptText(wrappedKey, loadMasterKey()), 'hex');

module.exports = {
    getMasterKey: loadMasterKey,
    generateSessionKey,
    encryptText,
    decryptText,
    wrapKey,
    unwrapKey,
};
