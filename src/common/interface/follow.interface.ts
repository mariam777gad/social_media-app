import { FollowStatusEnum } from "../enum";
import { UserId } from "./user.interface.js";


export interface IFollow {
    follower_id: UserId;
    following_id: UserId;
    status: FollowStatusEnum;
}