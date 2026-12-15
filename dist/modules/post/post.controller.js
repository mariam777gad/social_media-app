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
const express_1 = require("express");
const middleware_1 = require("../../middleware");
const post_service_1 = __importDefault(require("./post.service"));
const validators = __importStar(require("./post.validation.js"));
const multer_1 = require("../../common/utils/multer");
const router = (0, express_1.Router)({ caseSensitive: true, strict: true });
router.get("/", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.listPosts), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.list(req.user, req.validate.query);
    return { message: 'Done', data };
}));
router.get("/my-posts", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.listPosts), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.myPosts(req.user, req.validate.query);
    return { message: 'Done', data };
}));
router.get("/:postId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.postById), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.getPostById(req.validate.params, req.user);
    return { message: 'Comment Reaction changed Successfully', data };
}));
router.post("/create-post", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    multerMiddelware: (0, multer_1.localFileUpload)({}).array('attachments', 3),
    validation: multer_1.fileValidation.image,
    isRequired: false
}), (0, middleware_1.validation)(validators.postSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.createPost(req.validate.body, req.user, req.files);
    return { message: 'Post Created Successfully', data };
}));
router.patch("/update-post/:postId", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    multerMiddelware: (0, multer_1.localFileUpload)({}).array('attachments', 3),
    validation: multer_1.fileValidation.image,
    isRequired: false
}), (0, middleware_1.validation)(validators.updatePostSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.updatePost(req.validate.params, req.validate.body, req.user, req.files);
    return { message: 'Post Updated Successfully', data };
}));
router.patch("/change-react/:postId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.postRections), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.changeReact(req.validate.params, req.validate.body, req.user);
    return { message: 'Post Reaction changed Successfully', data };
}));
router.delete("/remove-react/:postId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.postRections), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.removeReact(req.validate.params, req.validate.body, req.user);
    return { message: 'Post Reaction deleted Successfully', data };
}));
router.patch("/react/:postId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.postRections), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.react(req.validate.params, req.validate.body, req.user);
    return { message: 'Post Reaction changed Successfully', data };
}));
router.delete("/hard-delete/:postId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.postById), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.hardDeletePost(req.validate.params, req.user);
    return { message: 'Post deleted Successfully', data };
}));
router.delete("/soft-delete/:postId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.postById), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.softDeletePost(req.validate.params, req.user);
    return { message: 'Post deleted Successfully', data };
}));
exports.default = router;
