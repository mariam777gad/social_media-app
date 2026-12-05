"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FollowModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../../common/enum");
const followSchema = new mongoose_1.default.Schema({
    follower_id: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    following_id: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    status: {
        type: Number,
        enum: enum_1.FollowStatusEnum,
        required: true,
        default: enum_1.FollowStatusEnum.PENDING
    }
}, {
    collection: 'SOCIAL_APP_FOLLOWS',
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    optimisticConcurrency: true,
    validateBeforeSave: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true }
});
followSchema.index({
    follower_id: 1,
    following_id: 1
}, {
    unique: true
});
exports.FollowModel = mongoose_1.default.models.Follow || mongoose_1.default.model("Follow", followSchema);
