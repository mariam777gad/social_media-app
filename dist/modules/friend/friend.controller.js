"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middleware_1 = require("../../middleware");
const validators = __importStar(require("./friend.validation.js"));
const friend_service_js_1 = __importDefault(require("./friend.service.js"));
const router = (0, express_1.Router)({ strict: true, caseSensitive: true });
router.post('/friend-request', (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.friendRequestSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await friend_service_js_1.default.friendRequest(req.validate.body, req.user);
    return { status: 201, data };
}));
router.patch('/accept-friend-request/:friendRequestId', (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.acceptFriendRequestSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await friend_service_js_1.default.acceptFriendRequest(req.validate.params, req.user);
    return { status: 201, data };
}));
router.patch('/cancel-friend-request/:friendRequestId', (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.acceptFriendRequestSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await friend_service_js_1.default.cancelFriendRequest(req.validate.params, req.user);
    return { status: 201, data };
}));
router.get('/my-friends', (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await friend_service_js_1.default.getMyFriends(req.user);
    return { status: 200, data };
}));
router.patch('/unfriend/:receiverId', (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.unfriendSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await friend_service_js_1.default.unfriend(req.validate.params, req.user);
    return { status: 201, data };
}));
router.patch('/block-user/:receiverId', (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.unfriendSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await friend_service_js_1.default.blockUser(req.validate.params, req.user);
    return { status: 201, data };
}));
router.patch('/unblock-user/:receiverId', (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.unfriendSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await friend_service_js_1.default.unblockUser(req.validate.params, req.user);
    return { status: 201, data };
}));
exports.default = router;
