"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FollowRepository = void 0;
const base_repository_js_1 = require("./base.repository.js");
const model_1 = require("../../DB/model");
class FollowRepository extends base_repository_js_1.DataBaseRepository {
    constructor() {
        super(model_1.FollowModel);
    }
}
exports.FollowRepository = FollowRepository;
