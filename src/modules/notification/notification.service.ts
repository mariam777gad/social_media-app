import { NotFoundException } from "../../common/exception"
import { INotification, IPaginate } from "../../common/interface"
import { UserRepository, NotificationRepository } from "../../common/repository"
import { cacheService, CacheService, cloudService, CloudService, tokenService, TokenService } from "../../common/service"
import { toObjectId } from "../../common/utils"
import { HUser } from "../../DB/model"
import { CreateNotificationDTO } from "./dto"

export class NotificationService {
    private readonly userRepository: UserRepository
    private readonly notificationRepository: NotificationRepository
    private readonly casheService: CacheService
    private readonly tokenService: TokenService
    private readonly cloudService: CloudService
    constructor() {
        this.userRepository = new UserRepository()
        this.notificationRepository = new NotificationRepository()
        this.casheService = cacheService
        this.tokenService = tokenService
        this.cloudService = cloudService
    }

    async createNotification({ recipient_id, type, target_id }: CreateNotificationDTO,
        user: HUser): Promise<INotification> {
        const notification = await this.notificationRepository.createOne({
            data: {
                sender_id: user._id,
                recipient_id: toObjectId(recipient_id),
                type: type,
                target_id: toObjectId(target_id)
            }
        });

        return notification.toJSON();
    }

    async getMyNotifications(
        user: HUser,
    ): Promise<IPaginate<INotification>> {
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

        const docs: INotification[] = [];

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


    async getNotificationById(
        { notificationId }: { notificationId: string },
        user: HUser
    ): Promise<INotification> {
        const notification = await this.notificationRepository.findOne({
            filter: {
                _id: toObjectId(notificationId),
                recipient_id: user._id
            }
        });

        if (!notification) {
            throw new NotFoundException('Notification not found');
        }

        return notification.toJSON();
    }

    async markAsRead(
        { notificationId }: { notificationId: string },
        user: HUser
    ): Promise<INotification> {
        const notification = await this.notificationRepository.findOneAndUpdate({
            filter: {
                _id: toObjectId(notificationId),
                recipient_id: user._id
            },
            update: {
                isRead: true
            }
        });

        if (!notification) {
            throw new NotFoundException('Notification not found');
        }
        return notification.toJSON();
    }

    async deleteNotification(
        { notificationId }: { notificationId: string },
        user: HUser
    ): Promise<any> {
        const notification = await this.notificationRepository.findOne({
            filter: {
                _id: toObjectId(notificationId),
                recipient_id: user._id
            }
        });

        if (!notification) {
            throw new NotFoundException('Notification not found');
        }

        const result = await this.notificationRepository.deleteOne({
            filter: {
                _id: toObjectId(notificationId),
                recipient_id: user._id
            }
        });

        return result;
    }

}

export default new NotificationService()


