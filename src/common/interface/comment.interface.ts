import mongoose from "mongoose";
import { IUser } from "./user.interface.js";
import { IPost, IReaction } from "./post.interface.js";


export interface IComment {
    postId: mongoose.Types.ObjectId | IPost,
    commentId?: mongoose.Types.ObjectId | IComment,

    folderId: number
    content: string,
    attachments: string[],
    createdBy: mongoose.Types.ObjectId | IUser,
    mentions?: mongoose.Types.ObjectId[] | IUser[],
    reactions: IReaction[],
    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?: Date
}