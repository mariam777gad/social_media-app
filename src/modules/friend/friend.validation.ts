import * as zod from 'zod'
import { GeneralValidationFields } from '../../common/utils'
import { LanguageEnum } from '../../common/enum'


export const friendRequestSchema = (lang: LanguageEnum) => {
    return zod.object({
        body: zod.strictObject({
            receiverId: GeneralValidationFields.id(lang),
            note: zod.string().optional()
        })
    })
}

export const unfriendSchema = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            receiverId: GeneralValidationFields.id(lang)
        })
    })
}

export const acceptFriendRequestSchema = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            friendRequestId: GeneralValidationFields.id(lang)
        })
    })
}
