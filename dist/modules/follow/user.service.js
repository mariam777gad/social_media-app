"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FollowService = void 0;
const repository_1 = require("../../common/repository");
const service_1 = require("../../common/service");
class FollowService {
    userRepository;
    casheService;
    tokenService;
    cloudService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.casheService = service_1.cacheService;
        this.tokenService = service_1.tokenService;
        this.cloudService = service_1.cloudService;
    }
}
exports.FollowService = FollowService;
exports.default = new FollowService();
