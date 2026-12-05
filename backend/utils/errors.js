'use strict';

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const notImplemented = (name) => {
    throw new HttpError(501, `${name} is not implemented yet`);
};

const catchAsync = (handler) => (req, res, next) => handler(req, res, next).catch(next);

const sendError = (res, status, error, extra = {}) => res.status(status).json({ error, ...extra });

module.exports = { HttpError, notImplemented, catchAsync, sendError };
