"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateSchema = void 0;
const zod = __importStar(require("zod"));
const utils_1 = require("../../../common/utils");
const updateSchema = (lang) => {
    return zod.object({
        body: zod.strictObject({
            firstName: utils_1.GeneralValidationFields.firstName(lang).optional(),
            lastName: utils_1.GeneralValidationFields.lastName(lang).optional(),
            userName: utils_1.GeneralValidationFields.userName(lang).optional(),
            phone: utils_1.GeneralValidationFields.phone.optional(),
            gender: utils_1.GeneralValidationFields.gender.optional(),
            DOB: utils_1.GeneralValidationFields.DOB.optional(),
        }).refine(data => Object.keys(data).length > 0, { message: 'Send at least one field' }),
    });
};
exports.updateSchema = updateSchema;
