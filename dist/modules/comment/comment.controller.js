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
const express_1 = require("express");
const middleware_1 = require("../../middleware");
const validators = __importStar(require("./comment.validation"));
const comment_service_js_1 = require("./comment.service.js");
const multer_1 = require("../../common/utils/multer");
const router = (0, express_1.Router)({ caseSensitive: true, strict: true });
router.post("/create-comment/:postId", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    multerMiddelware: (0, multer_1.localFileUpload)({}).array('attachments', 3),
    validation: multer_1.fileValidation.image,
    isRequired: false
}), (0, middleware_1.validation)(validators.createComment), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_js_1.commentService.createComment(req.user, req.validate.params, req.validate.body, req.files);
    return { message: 'Done', data };
}));
router.post("/reply-comment/:postId/:commentId", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    multerMiddelware: (0, multer_1.localFileUpload)({}).array('attachments', 3),
    validation: multer_1.fileValidation.image,
    isRequired: false
}), (0, middleware_1.validation)(validators.replyComment), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_js_1.commentService.replyComment(req.user, req.validate.params, req.validate.body, req.files);
    return { message: 'Done', data };
}));
router.get("/:postId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.listComments), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_js_1.commentService.listComments(req.user, req.validate.params, req.validate.query);
    return { message: 'Done', data };
}));
router.patch("/update-comment/:postId/:commentId", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    multerMiddelware: (0, multer_1.localFileUpload)({}).array('attachments', 3),
    validation: multer_1.fileValidation.image,
    isRequired: false
}), (0, middleware_1.validation)(validators.updateComment), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_js_1.commentService.updateComment(req.user, req.validate.params, req.validate.body, req.files);
    return { message: 'Comment Updated Successfully', data };
}));
router.patch("/react/:postId/:commentId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.commentRections), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_js_1.commentService.react(req.validate.params, req.validate.body, req.user);
    return { message: 'Comment Reaction changed Successfully', data };
}));
router.get("/:postId/:commentId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.commentById), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_js_1.commentService.getCommentById(req.validate.params, req.user);
    return { message: 'Comment Reaction changed Successfully', data };
}));
router.delete("/hard-delete/:postId/:commentId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.commentById), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_js_1.commentService.hardDeleteComment(req.validate.params, req.user);
    return { message: 'Comment Deleted Successfully', data };
}));
router.delete("/soft-delete/:postId/:commentId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.commentById), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_js_1.commentService.softDeleteComment(req.validate.params, req.user);
    return { message: 'Comment Deleted Successfully', data };
}));
exports.default = router;
