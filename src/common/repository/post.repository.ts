import { DataBaseRepository } from "./base.repository.js";
import { IPost } from "../interface";
import { PostModel } from "../../DB/model";


export class PostRepository extends DataBaseRepository<IPost> {
    constructor() {
        super(PostModel)
    }

}