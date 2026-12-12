import * as zod from 'zod'
import { LanguageEnum, ReactionEnum } from '../../common/enum'
import { GeneralValidationFields } from '../../common/utils'

export const createComment = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            postId: GeneralValidationFields.id(lang),
        }),
        body: zod.strictObject({
            content: zod.string().min(5).max(50000).optional(),
            mentions: zod.array(GeneralValidationFields.id(lang)).min(1).max(5).optional(),
        }),
        files: zod.array(GeneralValidationFields.file(lang).optional()).optional(),

    }).superRefine((data, ctx) => {

        if (!data.body?.content?.length && !data.files?.length) {
            ctx.addIssue({
                code: "custom",
                path: ['content', 'body'],
                message: "content is required "
            })
        }

        if (data.body?.mentions?.length) {
            data.body.mentions = [... new Set(data.body.mentions)]
        }

    })
}

export const replyComment = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            postId: GeneralValidationFields.id(lang),
            commentId: GeneralValidationFields.id(lang),
        }),
        body: zod.strictObject({
            content: zod.string().min(5).max(50000).optional(),
            mentions: zod.array(GeneralValidationFields.id(lang)).min(1).max(5).optional(),
        }),
        files: zod.array(GeneralValidationFields.file(lang)).optional(),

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

export const updateComment = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            postId: GeneralValidationFields.id(lang),
            commentId: GeneralValidationFields.id(lang),

        }),
        body: zod.strictObject({
            content: zod.string().min(2).max(50000).optional(),
            mentions: zod.array(GeneralValidationFields.id(lang)).min(1).max(5).optional(),
            removeAttachments: zod.array(zod.string()).min(1).optional(),
            removeMentions: zod.array(GeneralValidationFields.id(lang)).min(1).optional(),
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
        if (data.body?.removeMentions?.length) {
            data.body.removeMentions = [... new Set(data.body.removeMentions)]
        }

        if (data.body?.removeAttachments?.length) {
            data.body.removeAttachments = [... new Set(data.body.removeAttachments)]
        }

    })
}

export const listComments = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            postId: GeneralValidationFields.id(lang),
        }),
        query: zod.strictObject({
            page: zod.coerce.number().min(1),
            limit: zod.coerce.number().min(1),
            search: zod.string().min(1).optional()
        })
    })
}

export const commentRections = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            postId: GeneralValidationFields.id(lang),
            commentId: GeneralValidationFields.id(lang),
        }),
        body: zod.strictObject({
            emoji: zod.enum(ReactionEnum).default(ReactionEnum.LIKE)
        })
    })
}

export const commentById = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            postId: GeneralValidationFields.id(lang),
            commentId: GeneralValidationFields.id(lang),
        })
    })
} 