import * as zod from 'zod'
import { GeneralValidationFields } from '../../common/utils'
import { LanguageEnum } from '../../common/enum'

export const loginSchema = (lang: LanguageEnum) => {
    return zod.strictObject({
        email: GeneralValidationFields.email(lang),
        password: GeneralValidationFields.password(lang),
        FCM: zod.string().optional()
    })
}

export const login = (lang: LanguageEnum) => {
    return zod.object({
        body: loginSchema(lang),
        //query: zod.strictObject({ language: zod.enum(['ar', 'en']).default('en'), })
    })
}

export const signUpSchema = (lang: LanguageEnum) => {
    return zod.object({
        body: loginSchema(lang).safeExtend({
            userName: GeneralValidationFields.userName(lang),
            phone: GeneralValidationFields.phone,
            confirmPassword: GeneralValidationFields.confirmPassword(lang),
            gender: GeneralValidationFields.gender,
            role: GeneralValidationFields.role,
            provider: GeneralValidationFields.provider,
            DOB: GeneralValidationFields.DOB,
            isTwoFactorEnabled: GeneralValidationFields.isTwoFactorEnabled
        }).superRefine((data, ctx) => {
            GeneralValidationFields.matchedFields({ original: 'password', copy: 'confirmPassword', data, ctx, lang })

            if (!data.userName?.includes(" ")) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['userName'],
                    message: 'UserName must contain spaces'
                });
            }
        })
    })
}

export const confirmEmail = (lang: LanguageEnum) => {
    return zod.object({
        body: zod.strictObject({
            email: GeneralValidationFields.email(lang),
            otp: GeneralValidationFields.otp(lang)
        })
    })
}

export const reSendConfirmEmail = (lang: LanguageEnum) => {
    return zod.object({
        body: zod.strictObject({
            email: GeneralValidationFields.email(lang),
        })
    })
}

export const reSetForgetPassword = (lang: LanguageEnum) => {
    return zod.object({
        body: zod.strictObject({
            email: GeneralValidationFields.email(lang),
            otp: GeneralValidationFields.otp(lang),
            password: GeneralValidationFields.password(lang),
            confirmPassword: GeneralValidationFields.confirmPassword(lang),
        }).superRefine((data, ctx) => {
            GeneralValidationFields.matchedFields({ original: 'password', copy: 'confirmPassword', data, ctx, lang })
        })
    })
}

