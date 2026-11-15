import { LanguageEnum } from "../../common/enum"
import { GeneralValidationFields } from "../../common/utils"
import * as zod from 'zod'

export const updateSchema = (lang: LanguageEnum) => {
    return zod.object({
        body: zod.strictObject({
            firstName: GeneralValidationFields.firstName(lang).optional(),
            lastName: GeneralValidationFields.lastName(lang).optional(),
            userName: GeneralValidationFields.userName(lang).optional(),
            phone: GeneralValidationFields.phone.optional(),
            gender: GeneralValidationFields.gender.optional(),
            DOB: GeneralValidationFields.DOB.optional(),
        }).refine(data => Object.keys(data).length > 0, { message: 'Send at least one field' }),
    })
}

export const privateSchema = () => {
    return zod.object({
        body: zod.strictObject({
            isPrivate: GeneralValidationFields.isPrivate,
        })
    })
}

export const searchSchema = (lang: LanguageEnum) => {
    return zod.object({
        query: zod.strictObject({
            name: zod.string().trim().min(2).max(50),
            page: zod.coerce.number().min(1).default(1),
            limit: zod.coerce.number().min(1).max(50).default(10),
        }),
    })
}

export const followAndUnFollowSchema = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            followingId: GeneralValidationFields.id(lang),
        }),
    })
}