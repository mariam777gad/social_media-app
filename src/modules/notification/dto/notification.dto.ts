
import * as zod from 'zod'
import { createNotification, NotificationId, Notificationlist } from '../notification.validation.js';


export type CreateNotificationDTO = zod.infer<ReturnType<typeof createNotification>>
export type NotificationIdDTO = zod.infer<ReturnType<typeof NotificationId>>
export type NotificationlistDTO = zod.infer<ReturnType<typeof Notificationlist>>
