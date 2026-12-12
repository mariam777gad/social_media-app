import * as zod from 'zod'
import { GenderEnum, LanguageEnum, ProviderEnum, RoleEnum } from '../enum'
import mongoose from 'mongoose'

type MessageKeys = 100 | 101 | 102 | 103;


const ValidationMessages = {
    100: {
        ar: 'اسم المستخدم يجب ان يكون أكثر من 2 حرف',
        en: 'UserName must be at least 2 characters long'
    },
    101: {
        ar: 'اسم المستخدم يجب ان يكون أقل من 16 حرف',
        en: 'UserName must be at most 16 characters long'
    },
    102: {
        ar: 'البريد الإلكتروني غير صحيح',
        en: 'Please Enter Valid Email Formate like: example@any.com'
    },
    103: {
        ar: 'كلمة المرور يجب ان تكون على الأقل 8 أحرف، تحتوي على حرف كبير واحد على الأقل، وحرف صغير واحد على الأقل، ورقم واحد على الأقل، وحرف خاص واحد على الأقل',
        en: 'Minimum eight characters, at least one uppercase letter, one lowercase letter, one number and one special character'
    },
}


const getValidationMessage = (code: MessageKeys, lang: LanguageEnum) => {
    return lang === LanguageEnum.AR ? ValidationMessages[code].ar : ValidationMessages[code].en
}


const matchedFields = ({ original, copy, data, ctx, lang }: { original: string, copy: string, data: any, ctx: zod.RefinementCtx, lang?: LanguageEnum }) => {
    if (data[original] !== data[copy]) {
        ctx.addIssue({
            code: 'custom',
            path: [copy],
            message: lang === LanguageEnum.AR ? `${copy} لا يطابق ${original}` : `${copy} does not match ${original}`,
        });
    }
}
export const GeneralValidationFields = {
    email: (lang: LanguageEnum) => zod.email({ message: getValidationMessage(102, lang) }),
    password: (lang: LanguageEnum) => zod.string().regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
        message: getValidationMessage(103, lang)
    }),
    userName: (lang: LanguageEnum) => zod.string().min(2, {
        message: getValidationMessage(100, lang)
    }).max(16, {
        message: getValidationMessage(101, lang)
    }),
    firstName: (lang: LanguageEnum) => zod.string().min(2, {
        message: getValidationMessage(100, lang)
    }).max(16, {
        message: getValidationMessage(101, lang)
    }),
    lastName: (lang: LanguageEnum) => zod.string().min(2, {
        message: getValidationMessage(100, lang)
    }).max(16, {
        message: getValidationMessage(101, lang)
    }),
    confirmPassword: (lang: LanguageEnum) => zod.string().regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
        message: getValidationMessage(103, lang)
    }),
    phone: zod.e164(),
    gender: zod.enum(GenderEnum),
    role: zod.enum(RoleEnum),
    provider: zod.enum(ProviderEnum),
    DOB: zod.iso.date(),
    otp: (lang: LanguageEnum) => zod.string().regex(/^\d{6}$/, { error: 'Invalid Code' }),
    isTwoFactorEnabled: zod.boolean(),
    id: (lang: LanguageEnum) => zod.string().refine((data) => {
        return mongoose.Types.ObjectId.isValid(data)
    }, { message: "invalid receiver Id" }),
    file: (lang: LanguageEnum) => zod.object({
        fieldname: zod.string(),
        originalname: zod.string(),
        encoding: zod.string(),
        mimetype: zod.string(),
        buffer: zod.instanceof(Buffer),
        size: zod.number(),
        path: zod.string().optional(),
    }),
    isPrivate: zod.boolean(),
    matchedFields,
}


