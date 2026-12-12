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
exports.postById = exports.postRections = exports.updatePostSchema = exports.postSchema = exports.listPosts = void 0;
const enum_1 = require("../../common/enum");
const utils_1 = require("../../common/utils");
const zod = __importStar(require("zod"));
const listPosts = (lang) => {
    return zod.object({
        query: zod.strictObject({
            page: zod.coerce.number().min(1),
            limit: zod.coerce.number().min(1),
            search: zod.string().min(1).optional()
        })
    });
};
exports.listPosts = listPosts;
const postSchema = (lang) => {
    return zod.object({
        body: zod.strictObject({
            content: zod.string().min(5).max(50000).optional(),
            mentions: zod.array(utils_1.GeneralValidationFields.id(lang)).min(1).max(5).optional(),
            allowShare: zod.stringbool({ truthy: ['true'], falsy: ['false'] }).default(true),
            privacy: zod.coerce.number().pipe(zod.union([
                zod.literal(enum_1.PrivacyEnum.FRIENDS),
                zod.literal(enum_1.PrivacyEnum.PRIVATE),
                zod.literal(enum_1.PrivacyEnum.PUBLIC)
            ])).default(enum_1.PrivacyEnum.PUBLIC),
        }),
        files: zod.array(utils_1.GeneralValidationFields.file(lang).optional()).optional(),
    }).superRefine((data, ctx) => {
        if (!data.body?.content?.length && !data.files?.length) {
            ctx.addIssue({
                code: "custom",
                path: ['content'],
                message: "content is required "
            });
        }
        if (data.body?.mentions?.length) {
            data.body.mentions = [...new Set(data.body.mentions)];
        }
    });
};
exports.postSchema = postSchema;
const updatePostSchema = (lang) => {
    return zod.object({
        params: zod.strictObject({
            postId: utils_1.GeneralValidationFields.id(lang)
        }),
        body: zod.strictObject({
            content: zod.string().min(5).max(50000).optional(),
            removeAttachments: zod.array(zod.string()).min(1).optional(),
            removeMentions: zod.array(utils_1.GeneralValidationFields.id(lang)).min(1).optional(),
            mentions: zod.array(utils_1.GeneralValidationFields.id(lang)).min(1).max(5).optional(),
            allowShare: zod.stringbool({ truthy: ['true'], falsy: ['false'] }).optional(),
            privacy: zod.coerce.number().pipe(zod.union([
                zod.literal(enum_1.PrivacyEnum.FRIENDS),
                zod.literal(enum_1.PrivacyEnum.PRIVATE),
                zod.literal(enum_1.PrivacyEnum.PUBLIC)
            ])).optional(),
        }),
        files: zod.array(utils_1.GeneralValidationFields.file(lang).optional()).optional(),
    }).superRefine((data, ctx) => {
        if (data.body?.mentions?.length) {
            data.body.mentions = [...new Set(data.body.mentions)];
        }
        if (data.body?.removeMentions?.length) {
            data.body.removeMentions = [...new Set(data.body.removeMentions)];
        }
        if (data.body?.removeAttachments?.length) {
            data.body.removeAttachments = [...new Set(data.body.removeAttachments)];
        }
    });
};
exports.updatePostSchema = updatePostSchema;
const postRections = (lang) => {
    return zod.object({
        params: zod.strictObject({
            postId: utils_1.GeneralValidationFields.id(lang)
        }),
        body: zod.strictObject({
            emoji: zod.enum(enum_1.ReactionEnum).default(enum_1.ReactionEnum.LIKE)
        })
    });
};
exports.postRections = postRections;
const postById = (lang) => {
    return zod.object({
        params: zod.strictObject({
            postId: utils_1.GeneralValidationFields.id(lang)
        })
    });
};
exports.postById = postById;
