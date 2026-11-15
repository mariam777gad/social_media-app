"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getIssure = void 0;
const getIssure = (req) => {
    return `${req.protocol}://${req.get('host')}`;
};
exports.getIssure = getIssure;
