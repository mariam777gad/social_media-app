import { DataBaseRepository } from "./base.repository.js";
import { INotification } from "../interface";
import { NotificationModel } from "../../DB/model";


export class NotificationRepository extends DataBaseRepository<INotification> {
    constructor() {
        super(NotificationModel)
    }

}