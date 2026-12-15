import mongoose from "mongoose";
import { IUser } from "./user.interface.js";
import { PrivacyEnum, ReactionEnum } from "../enum";


export interface IReaction {
    emoji: ReactionEnum,
    createdBy: mongoose.Types.ObjectId | IUser,

    createdAt?: Date;
    updatedAt?: Date;
}
export interface IPost {
    folderId: number
    content: string,
    attachments: string[],
    createdBy: mongoose.Types.ObjectId | IUser,
    sharedBy: mongoose.Types.ObjectId[] | IUser[],
    mentions?: mongoose.Types.ObjectId[] | IUser[],
    allowShare: boolean,
    privacy: PrivacyEnum,
    reactions: IReaction[],
    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?: Date
}