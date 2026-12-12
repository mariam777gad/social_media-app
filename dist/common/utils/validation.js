"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeneralValidationFields = void 0;
const zod = __importStar(require("zod"));
const enum_1 = require("../enum");
const mongoose_1 = __importDefault(require("mongoose"));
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
};
const getValidationMessage = (code, lang) => {
    return lang === enum_1.LanguageEnum.AR ? ValidationMessages[code].ar : ValidationMessages[code].en;
};
const matchedFields = ({ original, copy, data, ctx, lang }) => {
    if (data[original] !== data[copy]) {
        ctx.addIssue({
            code: 'custom',
            path: [copy],
            message: lang === enum_1.LanguageEnum.AR ? `${copy} لا يطابق ${original}` : `${copy} does not match ${original}`,
        });
    }
};
exports.GeneralValidationFields = {
    email: (lang) => zod.email({ message: getValidationMessage(102, lang) }),
    password: (lang) => zod.string().regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
        message: getValidationMessage(103, lang)
    }),
    userName: (lang) => zod.string().min(2, {
        message: getValidationMessage(100, lang)
    }).max(16, {
        message: getValidationMessage(101, lang)
    }),
    firstName: (lang) => zod.string().min(2, {
        message: getValidationMessage(100, lang)
    }).max(16, {
        message: getValidationMessage(101, lang)
    }),
    lastName: (lang) => zod.string().min(2, {
        message: getValidationMessage(100, lang)
    }).max(16, {
        message: getValidationMessage(101, lang)
    }),
    confirmPassword: (lang) => zod.string().regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
        message: getValidationMessage(103, lang)
    }),
    phone: zod.e164(),
    gender: zod.enum(enum_1.GenderEnum),
    role: zod.enum(enum_1.RoleEnum),
    provider: zod.enum(enum_1.ProviderEnum),
    DOB: zod.iso.date(),
    otp: (lang) => zod.string().regex(/^\d{6}$/, { error: 'Invalid Code' }),
    isTwoFactorEnabled: zod.boolean(),
    id: (lang) => zod.string().refine((data) => {
        return mongoose_1.default.Types.ObjectId.isValid(data);
    }, { message: "invalid receiver Id" }),
    file: (lang) => zod.object({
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
};
