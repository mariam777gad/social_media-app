"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.globalErrorHandler = void 0;
const globalErrorHandler = (error, req, res, next) => {
    return res.status(error.status ?? 500).json({
        error_message: error.message || "Server Error",
        cause: error.cause,
        error: error,
        stack: error.stack,
    });
};
exports.globalErrorHandler = globalErrorHandler;
