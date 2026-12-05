import { NextFunction, Request, Response, Router } from "express";
import { authentication, ResponseFormatter, validation } from "../../middleware";
import { INotification, IPaginate, ISuccessResponse } from "../../common/interface";
import NotificationService from "./notification.service.js";
import * as validators from './notification.validation.js'

const router = Router({ caseSensitive: true, strict: true })

router.post("/create-notification",
    authentication(),
    validation(validators.createNotification),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<INotification>> => {
            const data = await NotificationService.createNotification(req.validate.body, req.user)
            return { message: 'Notification Created Successfully', data }
        }
    )
)

router.get("/my-notifications",
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<INotification>>> => {
            const { page, limit } = req.query;
            const data = await NotificationService.getMyNotifications(req.user);
            return { message: 'Notifications retrieved successfully', data };
        }
    )
);

router.get("/notification-by-id/:notificationId",
    authentication(),
    validation(validators.NotificationIdSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<INotification>> => {
            const data = await NotificationService.getNotificationById(req.validate.params, req.user);
            return { message: 'Notification retrieved successfully', data };
        }
    )
);

router.patch("/mark-as-read/:notificationId",
    authentication(),
    validation(validators.NotificationIdSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<INotification>> => {
            const data = await NotificationService.markAsRead(req.validate.params, req.user);
            return { message: 'Notification marked as read successfully', data };
        }
    )
);

router.delete("/delete-notification/:notificationId",
    authentication(),
    validation(validators.NotificationIdSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<any>> => {
            const data = await NotificationService.deleteNotification(req.validate.params, req.user);
            return { message: 'Notification deleted successfully', data };
        }
    )
);

export default router