"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostModel = exports.ReactionSchema = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../../common/enum");
exports.ReactionSchema = new mongoose_1.default.Schema({
    createdBy: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        required: true,
    },
    emoji: {
        type: Number,
        enum: enum_1.ReactionEnum,
        default: enum_1.ReactionEnum.LIKE
    }
}, {
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
});
const PostSchema = new mongoose_1.default.Schema({
    folderId: {
        type: Number,
        required: true
    },
    content: {
        type: String,
        min: 5,
        max: 100000,
        required: function () { return !this.attachments?.length; }
    },
    attachments: [String],
    createdBy: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        required: true,
    },
    sharedBy: [{
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: 'User'
        }],
    mentions: [{
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: 'User'
        }],
    allowShare: {
        type: Boolean,
        default: true
    },
    privacy: {
        type: Number,
        enum: enum_1.PrivacyEnum,
        default: enum_1.PrivacyEnum.PUBLIC
    },
    reactions: [exports.ReactionSchema],
    deletedAt: {
        type: Date
    }
}, {
    collection: 'SOCIAL_APP_POSTS',
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    optimisticConcurrency: true,
    validateBeforeSave: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true }
});
PostSchema.virtual("comments", {
    localField: "_id",
    foreignField: "postId",
    ref: "Comment",
    justOne: true
});
PostSchema.pre(['find', 'findOne', 'countDocuments', 'updateOne', 'updateMany', 'findOneAndUpdate'], function () {
    const query = this.getFilter();
    if (query.paranoid !== false) {
        this.setQuery({ ...query, deletedAt: null });
    }
});
exports.PostModel = mongoose_1.default.models.Post || mongoose_1.default.model('Post', PostSchema);
