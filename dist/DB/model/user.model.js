"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../../common/enum");
const UserSchema = new mongoose_1.default.Schema({
    firstName: {
        type: String,
        required: true,
        minLength: [2, `FirstName must be more than 2 char`],
        maxLength: [25, `LastName must be less than 25 char `]
    },
    lastName: {
        type: String,
        required: true,
        minLength: [2, `FirstName must be more than 2 char`],
        maxLength: [25, `LastName must be less than 25 char `]
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    gender: {
        type: Number,
        enum: enum_1.GenderEnum,
        default: enum_1.GenderEnum.MALE
    },
    password: {
        type: String,
        required: function () {
            return this.provider === enum_1.ProviderEnum.SYSTEM;
        }
    },
    DOB: Date,
    confirmEmail: Date,
    confirmPassword: Date,
    phone: String,
    image: String,
    changeCredentialTime: Date,
    role: {
        type: Number,
        enum: enum_1.RoleEnum,
        default: enum_1.RoleEnum.USER
    },
    provider: {
        type: Number,
        enum: enum_1.ProviderEnum,
        default: enum_1.ProviderEnum.SYSTEM
    },
    isTwoFactorEnabled: {
        type: Boolean,
        default: false
    },
    isPrivate: {
        type: Boolean,
        default: false
    },
    followers: [{
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: 'User'
        }],
    following: [{
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: 'User'
        }]
}, {
    collection: 'SARAHA_APP_USERS',
    timestamps: true,
    autoIndex: true,
    strict: true,
    strictQuery: true,
    optimisticConcurrency: true,
    validateBeforeSave: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true }
});
UserSchema.virtual('userName').set(function (value) {
    const [firstName, lastName] = value?.split(' ');
    this.set({ firstName, lastName });
}).get(function () {
    return `${this.firstName} ${this.lastName}`;
});
exports.UserModel = mongoose_1.default.models.User || mongoose_1.default.model('User', UserSchema);
