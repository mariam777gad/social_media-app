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
Object.defineProperty(exports, "__esModule", { value: true });
exports.reSetForgetPassword = exports.reSendConfirmEmail = exports.confirmEmail = exports.signUpSchema = exports.login = exports.loginSchema = void 0;
const zod = __importStar(require("zod"));
const utils_1 = require("../../common/utils");
const loginSchema = (lang) => {
    return zod.strictObject({
        email: utils_1.GeneralValidationFields.email(lang),
        password: utils_1.GeneralValidationFields.password(lang),
        FCM: zod.string().optional()
    });
};
exports.loginSchema = loginSchema;
const login = (lang) => {
    return zod.object({
        body: (0, exports.loginSchema)(lang),
    });
};
exports.login = login;
const signUpSchema = (lang) => {
    return zod.object({
        body: (0, exports.loginSchema)(lang).safeExtend({
            userName: utils_1.GeneralValidationFields.userName(lang),
            phone: utils_1.GeneralValidationFields.phone,
            confirmPassword: utils_1.GeneralValidationFields.confirmPassword(lang),
            gender: utils_1.GeneralValidationFields.gender,
            role: utils_1.GeneralValidationFields.role,
            provider: utils_1.GeneralValidationFields.provider,
            DOB: utils_1.GeneralValidationFields.DOB,
            isTwoFactorEnabled: utils_1.GeneralValidationFields.isTwoFactorEnabled
        }).superRefine((data, ctx) => {
            utils_1.GeneralValidationFields.matchedFields({ original: 'password', copy: 'confirmPassword', data, ctx, lang });
            if (!data.userName?.includes(" ")) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['userName'],
                    message: 'UserName must contain spaces'
                });
            }
        })
    });
};
exports.signUpSchema = signUpSchema;
const confirmEmail = (lang) => {
    return zod.object({
        body: zod.strictObject({
            email: utils_1.GeneralValidationFields.email(lang),
            otp: utils_1.GeneralValidationFields.otp(lang)
        })
    });
};
exports.confirmEmail = confirmEmail;
const reSendConfirmEmail = (lang) => {
    return zod.object({
        body: zod.strictObject({
            email: utils_1.GeneralValidationFields.email(lang),
        })
    });
};
exports.reSendConfirmEmail = reSendConfirmEmail;
const reSetForgetPassword = (lang) => {
    return zod.object({
        body: zod.strictObject({
            email: utils_1.GeneralValidationFields.email(lang),
            otp: utils_1.GeneralValidationFields.otp(lang),
            password: utils_1.GeneralValidationFields.password(lang),
            confirmPassword: utils_1.GeneralValidationFields.confirmPassword(lang),
        }).superRefine((data, ctx) => {
            utils_1.GeneralValidationFields.matchedFields({ original: 'password', copy: 'confirmPassword', data, ctx, lang });
        })
    });
};
exports.reSetForgetPassword = reSetForgetPassword;
