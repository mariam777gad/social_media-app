import { LanguageEnum, PrivacyEnum, ReactionEnum } from "../../common/enum"
import { GeneralValidationFields } from "../../common/utils"
import * as zod from 'zod'

export const listPosts = (lang: LanguageEnum) => {
    return zod.object({
        query: zod.strictObject({
            page: zod.coerce.number().min(1),
            limit: zod.coerce.number().min(1),
            search: zod.string().min(1).optional()
        })
    })
}

export const postSchema = (lang: LanguageEnum) => {
    return zod.object({
        body: zod.strictObject({
            content: zod.string().min(5).max(50000).optional(),
            mentions: zod.array(GeneralValidationFields.id(lang)).min(1).max(5).optional(),
            allowShare: zod.stringbool({ truthy: ['true'], falsy: ['false'] }).default(true),
            privacy: zod.coerce.number().pipe(zod.union([
                zod.literal(PrivacyEnum.FRIENDS),
                zod.literal(PrivacyEnum.PRIVATE),
                zod.literal(PrivacyEnum.PUBLIC)
            ])).default(PrivacyEnum.PUBLIC),

        }),
        files: zod.array(GeneralValidationFields.file(lang).optional()).optional(),

    }).superRefine((data, ctx) => {
        if (!data.body?.content?.length && !data.files?.length) {
            ctx.addIssue({
                code: "custom",
                path: ['content'],
                message: "content is required "
            })
        }

        if (data.body?.mentions?.length) {
            data.body.mentions = [... new Set(data.body.mentions)]
        }

    })
}

export const updatePostSchema = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            postId: GeneralValidationFields.id(lang)
        }),
        body: zod.strictObject({
            content: zod.string().min(5).max(50000).optional(),
            removeAttachments: zod.array(zod.string()).min(1).optional(),
            removeMentions: zod.array(GeneralValidationFields.id(lang)).min(1).optional(),
            mentions: zod.array(GeneralValidationFields.id(lang)).min(1).max(5).optional(),
            allowShare: zod.stringbool({ truthy: ['true'], falsy: ['false'] }).optional(),
            privacy: zod.coerce.number().pipe(zod.union([
                zod.literal(PrivacyEnum.FRIENDS),
                zod.literal(PrivacyEnum.PRIVATE),
                zod.literal(PrivacyEnum.PUBLIC)
            ])).optional(),

        }),
        files: zod.array(GeneralValidationFields.file(lang).optional()).optional(),

    }).superRefine((data, ctx) => {

        if (data.body?.mentions?.length) {
            data.body.mentions = [... new Set(data.body.mentions)]
        }

        if (data.body?.removeMentions?.length) {
            data.body.removeMentions = [... new Set(data.body.removeMentions)]
        }

        if (data.body?.removeAttachments?.length) {
            data.body.removeAttachments = [... new Set(data.body.removeAttachments)]
        }

    })
}

export const postRections = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            postId: GeneralValidationFields.id(lang)
        }),
        body: zod.strictObject({
            emoji: zod.enum(ReactionEnum).default(ReactionEnum.LIKE)
        })
    })
}

export const postById = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            postId: GeneralValidationFields.id(lang)
        })
    })
} 