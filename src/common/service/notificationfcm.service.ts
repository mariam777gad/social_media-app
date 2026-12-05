import { App, cert, initializeApp } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cacheService, CacheService } from "./cache.sevice";
import mongoose from "mongoose";

type UserIdType = mongoose.Types.ObjectId | string

export class NotificationFCMService {

    private client: App
    private cacheService: CacheService
    constructor() {
        this.client = initializeApp({
            credential: cert(JSON.parse(readFileSync(resolve('./src/config/socialapp-e5037-firebase-adminsdk-fbsvc-1c8ad6848e.json')) as unknown as string))

        })
        this.cacheService = cacheService
    }

    key({ userId }: { userId: UserIdType }) {
        return `User:FCM:${userId.toString()}`
    }

    async sAdd({ userId, FCM }: { userId: UserIdType, FCM: string }) {
        return await this.cacheService.sAdd({ key: this.key({ userId }), value: FCM })
    }

    async sRem({ userId, FCM }: { userId: UserIdType, FCM: string }) {
        return await this.cacheService.sRem({ key: this.key({ userId }), value: FCM })
    }

    async getFCMs({ userId }: { userId: UserIdType }) {
        return await this.cacheService.sMembers({ key: this.key({ userId }) })
    }

    async sCard({ userId }: { userId: UserIdType }) {
        return await this.cacheService.sCard({ key: this.key({ userId }) })
    }

    async removeFCMUser({ userId }: { userId: UserIdType }) {
        return await this.cacheService.Del({ key: this.key({ userId }) })
    }

    async sendNotification({
        token,
        notification
    }: {
        token: string,
        notification: { body: string, title: string, imageUrl?: string }
    }) {
        return await getMessaging(this.client).send({
            token,
            notification
        })
    }

    async sendNotifications({
        tokens,
        notification
    }: {
        tokens: string[],
        notification: { body: string, title: string, imageUrl?: string }
    }) {
        return await Promise.allSettled(tokens.map(token => this.sendNotification({ token, notification })))
    }
}

export const notificationFCMService = new NotificationFCMService()