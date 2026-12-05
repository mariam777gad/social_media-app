"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountStatusEnum = exports.LanguageEnum = exports.ProviderEnum = exports.RoleEnum = exports.GenderEnum = void 0;
var GenderEnum;
(function (GenderEnum) {
    GenderEnum[GenderEnum["MALE"] = 0] = "MALE";
    GenderEnum[GenderEnum["FEMALE"] = 1] = "FEMALE";
})(GenderEnum || (exports.GenderEnum = GenderEnum = {}));
var RoleEnum;
(function (RoleEnum) {
    RoleEnum[RoleEnum["USER"] = 0] = "USER";
    RoleEnum[RoleEnum["ADMIN"] = 1] = "ADMIN";
})(RoleEnum || (exports.RoleEnum = RoleEnum = {}));
var ProviderEnum;
(function (ProviderEnum) {
    ProviderEnum[ProviderEnum["SYSTEM"] = 0] = "SYSTEM";
    ProviderEnum[ProviderEnum["GOOGLE"] = 1] = "GOOGLE";
})(ProviderEnum || (exports.ProviderEnum = ProviderEnum = {}));
var LanguageEnum;
(function (LanguageEnum) {
    LanguageEnum[LanguageEnum["AR"] = 0] = "AR";
    LanguageEnum[LanguageEnum["EN"] = 1] = "EN";
})(LanguageEnum || (exports.LanguageEnum = LanguageEnum = {}));
var AccountStatusEnum;
(function (AccountStatusEnum) {
    AccountStatusEnum[AccountStatusEnum["ARCHIVE"] = 0] = "ARCHIVE";
    AccountStatusEnum[AccountStatusEnum["ACTIVE"] = 1] = "ACTIVE";
})(AccountStatusEnum || (exports.AccountStatusEnum = AccountStatusEnum = {}));
