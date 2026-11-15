"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRepository = void 0;
const base_repository_js_1 = require("./base.repository.js");
const model_1 = require("../../DB/model");
class UserRepository extends base_repository_js_1.DataBaseRepository {
    constructor() {
        super(model_1.UserModel);
    }
}
exports.UserRepository = UserRepository;
