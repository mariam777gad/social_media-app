"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationTypeEnum = void 0;
var NotificationTypeEnum;
(function (NotificationTypeEnum) {
    NotificationTypeEnum[NotificationTypeEnum["LIKE"] = 0] = "LIKE";
    NotificationTypeEnum[NotificationTypeEnum["COMMENT"] = 1] = "COMMENT";
    NotificationTypeEnum[NotificationTypeEnum["SHARE"] = 2] = "SHARE";
    NotificationTypeEnum[NotificationTypeEnum["FRIEND_REQUEST"] = 3] = "FRIEND_REQUEST";
    NotificationTypeEnum[NotificationTypeEnum["FOLLOW"] = 4] = "FOLLOW";
    NotificationTypeEnum[NotificationTypeEnum["REPLY"] = 5] = "REPLY";
})(NotificationTypeEnum || (exports.NotificationTypeEnum = NotificationTypeEnum = {}));
