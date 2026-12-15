"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const post_model_js_1 = require("./post.model.js");
const CommentSchema = new mongoose_1.default.Schema({
    postId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        required: true,
        ref: 'Post'
    },
    commentId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: 'Comment'
    },
    folderId: {
        type: Number,
        required: true
    },
    content: {
        type: String,
        min: 5,
        max: 50000,
        required: function () { return !this.attachments?.length; }
    },
    attachments: [String],
    createdBy: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    mentions: [{
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: 'User'
        }],
    reactions: [post_model_js_1.ReactionSchema],
    deletedAt: {
        type: Date
    }
}, {
    collection: 'SOCIAL_APP_COMMENTS',
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    optimisticConcurrency: true,
    validateBeforeSave: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true }
});
CommentSchema.virtual("replies", {
    localField: "_id",
    foreignField: "commentId",
    ref: "Comment",
    justOne: true
});
CommentSchema.pre(['find', 'findOne', 'countDocuments', 'updateOne', 'updateMany', 'findOneAndUpdate'], function () {
    const query = this.getFilter();
    if (query.paranoid !== false) {
        this.setQuery({ ...query, deletedAt: null });
    }
});
exports.CommentModel = mongoose_1.default.models.Comment || mongoose_1.default.model('Comment', CommentSchema);
