import mongoose, { HydratedDocument } from "mongoose";
import { IFollow } from "../../common/interface";
import { FollowStatusEnum } from "../../common/enum";

const followSchema = new mongoose.Schema<IFollow>(
    {
        follower_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        following_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        status: {
            type: Number,
            enum: FollowStatusEnum,
            required: true,
            default: FollowStatusEnum.PENDING
        }
    },
    {
        collection: 'SOCIAL_APP_FOLLOWS',
        timestamps: true,
        autoIndex: true,
        strict: true,
        strictQuery: true,
        optimisticConcurrency: true,
        validateBeforeSave: true,
        toObject: { virtuals: true },
        toJSON: { virtuals: true }
    }
);

// Prevent duplicate follows by creating a unique index on the combination of follower_id and following_id. 
// This ensures that a user cannot follow the same user multiple times.
followSchema.index(
    {
        follower_id: 1,
        following_id: 1
    },
    {
        unique: true
    }
);

export const FollowModel = mongoose.models.Follow || mongoose.model<IFollow>("Follow", followSchema);

export type HFollow = HydratedDocument<IFollow>