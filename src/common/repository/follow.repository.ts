import { DataBaseRepository } from "./base.repository.js";
import { FollowModel } from "../../DB/model";
import { IFollow } from "../interface";


export class FollowRepository extends DataBaseRepository<IFollow> {
    constructor() {
        super(FollowModel)
    }

}