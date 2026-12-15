import mongoose, { HydratedDocument } from "mongoose";
import { IComment } from "../../common/interface";
import { ReactionSchema } from "./post.model.js";


const CommentSchema = new mongoose.Schema<IComment>({
    postId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Post'
    },
    commentId: {
        type: mongoose.Schema.Types.ObjectId,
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
        required: function (this) { return !this.attachments?.length }
    },
    attachments: [String],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    mentions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    reactions: [ReactionSchema],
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
})

CommentSchema.virtual("replies", {
    localField: "_id",
    foreignField: "commentId",
    ref: "Comment",
    justOne: true
})

CommentSchema.pre(
    ['find', 'findOne', 'countDocuments', 'updateOne', 'updateMany', 'findOneAndUpdate'],
    function () {
        const query = this.getFilter()

        if (query.paranoid !== false) {
            this.setQuery({ ...query, deletedAt: null })
        }
    }
)

export const CommentModel = mongoose.models.Comment || mongoose.model<IComment>('Comment', CommentSchema)
export type HComment = HydratedDocument<IComment>