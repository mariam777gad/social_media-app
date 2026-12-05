"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const exception_1 = require("../../common/exception");
const repository_1 = require("../../common/repository");
const service_1 = require("../../common/service");
const utils_1 = require("../../common/utils");
class NotificationService {
    userRepository;
    notificationRepository;
    casheService;
    tokenService;
    cloudService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.notificationRepository = new repository_1.NotificationRepository();
        this.casheService = service_1.cacheService;
        this.tokenService = service_1.tokenService;
        this.cloudService = service_1.cloudService;
    }
    async createNotification({ recipient_id, type, target_id }, user) {
        const notification = await this.notificationRepository.createOne({
            data: {
                sender_id: user._id,
                recipient_id: (0, utils_1.toObjectId)(recipient_id),
                type: type,
                target_id: (0, utils_1.toObjectId)(target_id)
            }
        });
        return notification.toJSON();
    }
    async getMyNotifications(user) {
        const notifications = await this.notificationRepository.paginate({
            filter: {
                recipient_id: user._id
            },
            page: 1,
            limit: 5,
            options: {
                sort: {
                    createdAt: -1
                }
            }
        });
        const docs = [];
        for (const notification of notifications.docs) {
            docs.push(notification.toJSON());
        }
        return {
            count: notifications.count,
            limit: notifications.limit,
            page: notifications.page,
            pages: notifications.pages,
            docs
        };
    }
    async getNotificationById({ notificationId }, user) {
        const notification = await this.notificationRepository.findOne({
            filter: {
                _id: (0, utils_1.toObjectId)(notificationId),
                recipient_id: user._id
            }
        });
        if (!notification) {
            throw new exception_1.NotFoundException('Notification not found');
        }
        return notification.toJSON();
    }
    async markAsRead({ notificationId }, user) {
        const notification = await this.notificationRepository.findOneAndUpdate({
            filter: {
                _id: (0, utils_1.toObjectId)(notificationId),
                recipient_id: user._id
            },
            update: {
                isRead: true
            }
        });
        if (!notification) {
            throw new exception_1.NotFoundException('Notification not found');
        }
        return notification.toJSON();
    }
    async deleteNotification({ notificationId }, user) {
        const notification = await this.notificationRepository.findOne({
            filter: {
                _id: (0, utils_1.toObjectId)(notificationId),
                recipient_id: user._id
            }
        });
        if (!notification) {
            throw new exception_1.NotFoundException('Notification not found');
        }
        const result = await this.notificationRepository.deleteOne({
            filter: {
                _id: (0, utils_1.toObjectId)(notificationId),
                recipient_id: user._id
            }
        });
        return result;
    }
}
exports.NotificationService = NotificationService;
exports.default = new NotificationService();
