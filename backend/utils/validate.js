'use strict';

const MAX_ID = 2147483647;

const parseId = (text) => {
    const raw = String(text);
    if (raw.length === 0 || raw.startsWith('0')) return null;

    for (let index = 0; index < raw.length; index += 1) {
        const code = raw.charCodeAt(index);
        if (code < 48 || code > 57) return null;
    }

    const id = Number(raw);
    return id <= MAX_ID ? id : null;
};

module.exports = { parseId };
