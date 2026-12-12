import mongoose, { HydratedDocument } from "mongoose";
import { IFriendRequest, IUser } from "../../common/interface";
import { FriendRequestEnum } from "../../common/enum";

const FriendRequestSchema = new mongoose.Schema<IFriendRequest>({
    senderId: {
        type: mongoose.Types.ObjectId,
        ref: 'User',
        required: true
    },
    receiverId: {
        type: mongoose.Types.ObjectId,
        ref: 'User',
        required: true
    },
    note: {
        type: String,
        minlength: 3,
        maxlength: 500
    },
    status:{
        type:Number,
        enum:FriendRequestEnum,
        default: FriendRequestEnum.PENDING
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
})


export const FriendRequestModel = mongoose.models.FriendRequest || mongoose.model<IFriendRequest>('FriendRequest', FriendRequestSchema)
export type HFriendRequest = HydratedDocument<IFriendRequest>