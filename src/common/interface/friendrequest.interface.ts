import { FriendRequestEnum } from "../enum";
import { IUser, UserId } from "./user.interface.js";


export interface IFriendRequest {
    senderId: UserId | IUser;
    receiverId: UserId | IUser;
    note?: string;
    status: FriendRequestEnum;
    createdAt?: string;
    updatedAt?: string;
}

