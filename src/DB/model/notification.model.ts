import mongoose, { HydratedDocument } from "mongoose";
import { INotification, } from "../../common/interface";
import { NotificationTypeEnum } from "../../common/enum";

const NotificationSchema = new mongoose.Schema<INotification>({
    sender_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    recipient_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    type: {
        type: Number,
        enum: NotificationTypeEnum,
        default: NotificationTypeEnum.LIKE
    },
    target_id: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    isRead: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    collection: 'SOCIAL_APP_NOTIFICATIONS',
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    optimisticConcurrency: true,
    validateBeforeSave: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true }
})


export const NotificationModel = mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema)
export type HNotification = HydratedDocument<INotification>