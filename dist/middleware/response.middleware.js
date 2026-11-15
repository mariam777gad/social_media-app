"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResponseFormatter = void 0;
const ResponseFormatter = (handler) => {
    return async (req, res, next) => {
        const { status = 200, message = "true", data = undefined, extra = undefined } = await handler(req, res, next) || {};
        if (res.headersSent) {
            return;
        }
        res.status(status).json({ status, message, data, extra });
    };
};
exports.ResponseFormatter = ResponseFormatter;
