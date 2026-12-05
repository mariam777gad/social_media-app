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
const user_service_js_1 = __importDefault(require("./user.service.js"));
const validators = __importStar(require("./user.validation.js"));
const multer_1 = require("../../common/utils/multer");
const router = (0, express_1.Router)({ caseSensitive: true, strict: true });
router.get("/", (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await user_service_js_1.default.profile(req.user);
    return { message: 'User Found ', data };
}));
router.patch("/", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.updateSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const result = await user_service_js_1.default.updateUserInfo(req.user, req.validate.body);
    return { message: 'User Data Updated Successfully ', data: result };
}));
router.patch("/privacy", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.privateSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const result = await user_service_js_1.default.changeAccountPrivacy(req.user, req.validate.body);
    return { message: 'User Privacy Updated Successfully ', data: result };
}));
router.get('/search', (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.searchSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await user_service_js_1.default.getUsers(req.user, req.validate.query);
    return { message: 'Users Fetched Successfully', data };
}));
router.get('/suggestions', (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await user_service_js_1.default.getSuggestion(req.user);
    return { message: 'Suggestions Fetched Successfully', data };
}));
router.patch("/profile-image", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    isRequired: true,
    multerMiddelware: (0, multer_1.localFileUpload)({}).single('attachment'),
    customPath: "User",
    validation: multer_1.fileValidation.image
}), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const account = await user_service_js_1.default.profileImage(req.file, req.user);
    return { message: 'User Image Added Successfully ', data: account };
}));
router.patch("/profile-cover-image", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    isRequired: true,
    multerMiddelware: (0, multer_1.localFileUpload)({}).array('attachments', 3),
    customPath: "UserCover",
    validation: multer_1.fileValidation.image
}), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const account = await user_service_js_1.default.profileCoverImages(req.files, req.user);
    return { message: 'User Image Cover Added Successfully ', data: account };
}));
router.patch("/delete-user-folder", (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const account = await user_service_js_1.default.deleteUserFolder(req.user);
    return { message: 'User Folder Deleted Successfully ', data: account };
}));
router.patch("/presigned-url", (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const url = await user_service_js_1.default.preSignedURL(req.body, req.user);
    return { message: 'Get PreSigned URL Successfully ', data: url };
}));
exports.default = router;
