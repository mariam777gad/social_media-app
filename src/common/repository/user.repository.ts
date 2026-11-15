import { DataBaseRepository } from "./base.repository.js";
import { IUser } from "../interface";
import { UserModel } from "../../DB/model";


export class UserRepository extends DataBaseRepository<IUser> {
    constructor() {
        super(UserModel)
    }

}