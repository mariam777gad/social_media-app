import { DataBaseRepository } from "./base.repository.js";
import { IComment } from "../interface";
import { CommentModel } from "../../DB/model";


export class CommentRepository extends DataBaseRepository<IComment> {
    constructor() {
        super(CommentModel)
    }

}