import { NextFunction, Request, Response, Router } from "express";
import { authentication, ResponseFormatter, validation } from "../../middleware";
import { INotification, IPaginate, ISuccessResponse } from "../../common/interface";
import notificationService from "./notification.service.js";
import * as validators from './notification.validation.js'
import { CreateNotificationDTO, NotificationIdDTO, NotificationlistDTO } from "./dto";

const router = Router({ caseSensitive: true, strict: true })

router.post("/create-notification",
    authentication(),
    validation(validators.createNotification),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<INotification | null>> => {
            const data = await notificationService.createNotification(req.validate.body as CreateNotificationDTO['body'], req.user)
            return { message: 'Notification Created Successfully', data }
        }
    )
)

router.get("/my-notifications",
    authentication(),
    validation(validators.Notificationlist),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<INotification> & { unreadCount: number }>> => {
            const data = await notificationService.getMyNotifications(req.user, req.validate.query as NotificationlistDTO['query']);
            return { message: 'Notifications retrieved successfully', data };
        }
    )
);

router.patch("/seen-all",
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await notificationService.markAllAsRead(req.user)
            return { message: 'Done', data }
        }
    )
)

router.get("/notification-by-id/:notificationId",
    authentication(),
    validation(validators.NotificationId),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<INotification>> => {
            const data = await notificationService.getNotificationById(req.validate.params as NotificationIdDTO['params'], req.user);
            return { message: 'Notification retrieved successfully', data };
        }
    )
);

router.patch("/mark-as-read/:notificationId",
    authentication(),
    validation(validators.NotificationId),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<INotification>> => {
            const data = await notificationService.markAsRead(req.validate.params as NotificationIdDTO['params'], req.user);
            return { message: 'Notification marked as read successfully', data };
        }
    )
);

router.delete("/hard-delete/:notificationId",
    authentication(),
    validation(validators.NotificationId),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await notificationService.hardDeleteNotification(req.validate.params as NotificationIdDTO['params'], req.user);
            return { message: 'Notification deleted successfully', data };
        }
    )
);

router.delete("/soft-delete/:notificationId",
    authentication(),
    validation(validators.NotificationId),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await notificationService.softDeleteNotification(req.validate.params as NotificationIdDTO['params'], req.user);
            return { message: 'Notification deleted successfully', data };
        }
    )
);

export default router