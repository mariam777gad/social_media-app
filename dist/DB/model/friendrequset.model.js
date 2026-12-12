"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FriendRequestModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../../common/enum");
const FriendRequestSchema = new mongoose_1.default.Schema({
    senderId: {
        type: mongoose_1.default.Types.ObjectId,
        ref: 'User',
        required: true
    },
    receiverId: {
        type: mongoose_1.default.Types.ObjectId,
        ref: 'User',
        required: true
    },
    note: {
        type: String,
        minlength: 3,
        maxlength: 500
    },
    status: {
        type: Number,
        enum: enum_1.FriendRequestEnum,
        default: enum_1.FriendRequestEnum.PENDING
    }
}, {
    collection: 'SOCIAL_APP_FRIEND_REQUESTS',
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    optimisticConcurrency: true,
    validateBeforeSave: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true }
});
exports.FriendRequestModel = mongoose_1.default.models.FriendRequest || mongoose_1.default.model('FriendRequest', FriendRequestSchema);
