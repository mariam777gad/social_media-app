import { NotFoundException } from "../../common/exception"
import { INotification, IPaginate } from "../../common/interface"
import { UserRepository, NotificationRepository } from "../../common/repository"
import { cacheService, CacheService, cloudService, CloudService, tokenService, TokenService } from "../../common/service"
import { toObjectId } from "../../common/utils"
import { HUser } from "../../DB/model"
import { CreateNotificationDTO, NotificationIdDTO, NotificationlistDTO } from "./dto"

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

    async createNotification({ recipient_id, type, target_id }: CreateNotificationDTO['body'], user: HUser): Promise<INotification | null> {

        if (recipient_id.toString() == user._id.toString()) { return null }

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

    async getMyNotifications(user: HUser, { limit, page }: NotificationlistDTO['query']): Promise<IPaginate<INotification> & { unreadCount: number }> {
        const notifications = await this.notificationRepository.paginate({
            filter: {
                recipient_id: user._id
            },
            page,
            limit,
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

        const unread = await this.notificationRepository.find({
            filter: { recipient_id: user._id, isRead: false }
        })

        return {
            count: notifications.count,
            limit: notifications.limit,
            page: notifications.page,
            pages: notifications.pages,
            unreadCount: unread.length,
            docs
        };
    }

    async getNotificationById({ notificationId }: NotificationIdDTO['params'], user: HUser): Promise<INotification> {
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

    async markAsRead({ notificationId }: NotificationIdDTO['params'], user: HUser): Promise<INotification> {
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

    async markAllAsRead(user: HUser): Promise<string> {
        await this.notificationRepository.updateMany({
            filter: { recipient_id: user._id, isRead: false },
            update: { isRead: true }
        })

        return 'All notifications marked as read'
    }

    async hardDeleteNotification({ notificationId }: NotificationIdDTO['params'], user: HUser): Promise<string> {
        const notification = await this.notificationRepository.findOneAndDelete({
            filter: {
                _id: toObjectId(notificationId),
                recipient_id: user._id
            }
        });

        if (!notification) {
            throw new NotFoundException('Notification not found');
        }

        return 'Notification Deleted Successfullt';
    }

    async softDeleteNotification({ notificationId }: NotificationIdDTO['params'], user: HUser): Promise<string> {
        const notification = await this.notificationRepository.findOneAndUpdate({
            filter: {
                _id: toObjectId(notificationId),
                recipient_id: user._id
            },
            update: { deletedAt: new Date() }
        })
        if (!notification) { throw new NotFoundException('Notification not found') }

        return 'Notification Deleted Successfully'
    }

    async deleteCommentNotifications(commentIds: string[]): Promise<void> {
        await this.notificationRepository.deleteMany({ filter: { target_id: { $in: commentIds } } })
    }
    
}

export default new NotificationService()


