"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrivacyEnum = exports.ReactionEnum = void 0;
var ReactionEnum;
(function (ReactionEnum) {
    ReactionEnum[ReactionEnum["LIKE"] = 0] = "LIKE";
    ReactionEnum[ReactionEnum["CARE"] = 1] = "CARE";
    ReactionEnum[ReactionEnum["LOVE"] = 2] = "LOVE";
    ReactionEnum[ReactionEnum["HAPPY"] = 3] = "HAPPY";
    ReactionEnum[ReactionEnum["SAD"] = 4] = "SAD";
})(ReactionEnum || (exports.ReactionEnum = ReactionEnum = {}));
var PrivacyEnum;
(function (PrivacyEnum) {
    PrivacyEnum[PrivacyEnum["PUBLIC"] = 0] = "PUBLIC";
    PrivacyEnum[PrivacyEnum["PRIVATE"] = 1] = "PRIVATE";
    PrivacyEnum[PrivacyEnum["FRIENDS"] = 2] = "FRIENDS";
})(PrivacyEnum || (exports.PrivacyEnum = PrivacyEnum = {}));
