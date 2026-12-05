"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationFCMService = exports.NotificationFCMService = void 0;
const firebase_admin_1 = require("firebase-admin");
const messaging_1 = require("firebase-admin/messaging");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const cache_sevice_1 = require("./cache.sevice");
class NotificationFCMService {
    client;
    cacheService;
    constructor() {
        this.client = (0, firebase_admin_1.initializeApp)({
            credential: (0, firebase_admin_1.cert)(JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.resolve)('./src/config/socialapp-e5037-firebase-adminsdk-fbsvc-1c8ad6848e.json'))))
        });
        this.cacheService = cache_sevice_1.cacheService;
    }
    key({ userId }) {
        return `User:FCM:${userId.toString()}`;
    }
    async sAdd({ userId, FCM }) {
        return await this.cacheService.sAdd({ key: this.key({ userId }), value: FCM });
    }
    async sRem({ userId, FCM }) {
        return await this.cacheService.sRem({ key: this.key({ userId }), value: FCM });
    }
    async getFCMs({ userId }) {
        return await this.cacheService.sMembers({ key: this.key({ userId }) });
    }
    async sCard({ userId }) {
        return await this.cacheService.sCard({ key: this.key({ userId }) });
    }
    async removeFCMUser({ userId }) {
        return await this.cacheService.Del({ key: this.key({ userId }) });
    }
    async sendNotification({ token, notification }) {
        return await (0, messaging_1.getMessaging)(this.client).send({
            token,
            notification
        });
    }
    async sendNotifications({ tokens, notification }) {
        return await Promise.allSettled(tokens.map(token => this.sendNotification({ token, notification })));
    }
}
exports.NotificationFCMService = NotificationFCMService;
exports.notificationFCMService = new NotificationFCMService();
