"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const repository_1 = require("../../../common/repository");
const service_1 = require("../../../common/service");
class NotificationService {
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
    async profile() {
        return;
    }
}
exports.NotificationService = NotificationService;
exports.default = new NotificationService();
