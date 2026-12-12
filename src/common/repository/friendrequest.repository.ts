import { DataBaseRepository } from "./base.repository.js";
import { IFriendRequest, IUser } from "../interface";
import { FriendRequestModel, UserModel } from "../../DB/model";


export class FriendRequestRepository extends DataBaseRepository<IFriendRequest> {
    constructor() {
        super(FriendRequestModel)
    }

}