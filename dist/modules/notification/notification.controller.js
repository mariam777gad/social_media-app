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
const notification_service_js_1 = __importDefault(require("./notification.service.js"));
const validators = __importStar(require("./notification.validation.js"));
const router = (0, express_1.Router)({ caseSensitive: true, strict: true });
router.post("/create-notification", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.createNotification), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await notification_service_js_1.default.createNotification(req.validate.body, req.user);
    return { message: 'Notification Created Successfully', data };
}));
router.get("/my-notifications", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.Notificationlist), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await notification_service_js_1.default.getMyNotifications(req.user, req.validate.query);
    return { message: 'Notifications retrieved successfully', data };
}));
router.patch("/seen-all", (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await notification_service_js_1.default.markAllAsRead(req.user);
    return { message: 'Done', data };
}));
router.get("/notification-by-id/:notificationId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.NotificationId), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await notification_service_js_1.default.getNotificationById(req.validate.params, req.user);
    return { message: 'Notification retrieved successfully', data };
}));
router.patch("/mark-as-read/:notificationId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.NotificationId), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await notification_service_js_1.default.markAsRead(req.validate.params, req.user);
    return { message: 'Notification marked as read successfully', data };
}));
router.delete("/hard-delete/:notificationId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.NotificationId), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await notification_service_js_1.default.hardDeleteNotification(req.validate.params, req.user);
    return { message: 'Notification deleted successfully', data };
}));
router.delete("/soft-delete/:notificationId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.NotificationId), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await notification_service_js_1.default.softDeleteNotification(req.validate.params, req.user);
    return { message: 'Notification deleted successfully', data };
}));
exports.default = router;
