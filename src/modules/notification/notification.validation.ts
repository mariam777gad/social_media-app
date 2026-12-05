import * as zod from 'zod'
import { LanguageEnum ,NotificationTypeEnum} from '../../common/enum'
import { GeneralValidationFields } from '../../common/utils'


export const createNotification = (lang: LanguageEnum) => {
    return zod.object({
        body: zod.object({
            recipient_id: GeneralValidationFields.id(lang),
            type: zod.enum(NotificationTypeEnum),
            target_id: GeneralValidationFields.id(lang),
        })
    })
}

export const NotificationIdSchema = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            notificationId: GeneralValidationFields.id(lang),
        }),
    })
}