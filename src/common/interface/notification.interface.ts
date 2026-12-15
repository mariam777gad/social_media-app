import mongoose from "mongoose";
import { NotificationTypeEnum } from "../enum";

export interface INotification {
    recipient_id: mongoose.Types.ObjectId;
    sender_id: mongoose.Types.ObjectId;
    type: NotificationTypeEnum;
    target_id: mongoose.Types.ObjectId;
    isRead: boolean;
    createdAt: Date;
    deletedAt?: Date
}