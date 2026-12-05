
import * as zod from 'zod'
import { createNotification } from '../notification.validation.js';


export type CreateNotificationDTO = zod.infer<ReturnType<typeof createNotification>>['body']

