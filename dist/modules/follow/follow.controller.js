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
const validators = __importStar(require("./follow.validation.js"));
const follow_service_js_1 = __importDefault(require("./follow.service.js"));
const router = (0, express_1.Router)({ caseSensitive: true, strict: true });
router.post("/:followingId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.followAndUnFollowSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await follow_service_js_1.default.followUser(req.user, req.validate.params);
    return { message: 'User followed ', data };
}));
router.delete("/:followingId", (0, middleware_1.authentication)(), (0, middleware_1.validation)(validators.followAndUnFollowSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await follow_service_js_1.default.unfollowUser(req.user, req.validate.params);
    return { message: 'User unfollowed ', data };
}));
router.patch("/manage-follow-request/:followId", (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await follow_service_js_1.default.manageFollowRequest(req.user, req.params, req.body);
    return { message: 'User Follow Request Managed ', data };
}));
router.get("/get-my-following", (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await follow_service_js_1.default.getMyFollowing(req.user);
    return { message: 'User Follow Request Managed ', data };
}));
router.get("/get-my-followers", (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await follow_service_js_1.default.getMyFollowers(req.user);
    return { message: 'User Follow Request Managed ', data };
}));
router.get("/get-user-followers/:userId", (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await follow_service_js_1.default.getUserFollowers(req.user, req.params);
    return { message: 'User Follow Request Managed ', data };
}));
router.get("/get-user-following/:userId", (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await follow_service_js_1.default.getUserFollowing(req.user, req.params);
    return { message: 'User Follow Request Managed ', data };
}));
exports.default = router;
