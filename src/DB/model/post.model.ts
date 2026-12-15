import mongoose, { HydratedDocument } from "mongoose";
import { PrivacyEnum, ReactionEnum } from "../../common/enum";
import { IPost, IReaction } from "../../common/interface";

export const ReactionSchema = new mongoose.Schema<IReaction>({
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    emoji: {
        type: Number,
        enum: ReactionEnum,
        default: ReactionEnum.LIKE
    }

}, {
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
})



const PostSchema = new mongoose.Schema<IPost>({
    folderId: {
        type: Number,
        required: true
    },
    content: {
        type: String,
        min: 5,
        max: 100000,
        required: function (this) { return !this.attachments?.length }
    },
    attachments: [String],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    sharedBy: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    mentions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    allowShare: {
        type: Boolean,
        default: true
    },
    privacy: {
        type: Number,
        enum: PrivacyEnum,
        default: PrivacyEnum.PUBLIC
    },
    reactions: [ReactionSchema],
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
})

PostSchema.virtual("comments", {
    localField: "_id",
    foreignField: "postId",
    ref: "Comment",
    justOne: true
})

PostSchema.pre(
    ['find', 'findOne', 'countDocuments', 'updateOne', 'updateMany', 'findOneAndUpdate'],
    function () {
        const query = this.getFilter()

        if (query.paranoid !== false) {
            this.setQuery({ ...query, deletedAt: null })
        }
    }
)

export const PostModel = mongoose.models.Post || mongoose.model<IPost>('Post', PostSchema)
export type HPost = HydratedDocument<IPost>