"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentRepository = void 0;
const base_repository_js_1 = require("./base.repository.js");
const model_1 = require("../../DB/model");
class CommentRepository extends base_repository_js_1.DataBaseRepository {
    constructor() {
        super(model_1.CommentModel);
    }
}
exports.CommentRepository = CommentRepository;
