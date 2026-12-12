"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../../common/enum");
const security_1 = require("../../common/security");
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
    coverImage: [{
            type: String,
            ref: 'User'
        }],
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
    friends: [{
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: 'User'
        }],
    status: {
        type: Number,
        enum: enum_1.AccountStatusEnum,
        default: enum_1.AccountStatusEnum.ACTIVE
    },
    blockedUsers: [{
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: 'User'
        }],
    changeStatusAt: Date
}, {
    collection: 'SOCIAL_APP_USERS',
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
UserSchema.pre("save", async function () {
    if (this.isModified('password')) {
        this.password = await (0, security_1.hash)(this.password);
    }
    if (this.isModified('phone')) {
        this.phone = await (0, security_1.encryption)(this.phone);
    }
});
UserSchema.pre(["findOne", "find", 'countDocuments'], async function () {
    const query = this.getFilter();
    if (query.paranoid != false) {
        this.setQuery({
            ...query, status: { $ne: enum_1.AccountStatusEnum.ARCHIVE }
        });
    }
});
UserSchema.pre(["updateOne", "updateMany", 'findOneAndUpdate'], async function () {
    const query = this.getFilter();
    const update = this.getUpdate();
    if (update.status === enum_1.AccountStatusEnum.ARCHIVE) {
        this.setQuery({
            ...query, status: { $ne: enum_1.AccountStatusEnum.ARCHIVE }
        });
    }
    else if (update.status === enum_1.AccountStatusEnum.ACTIVE) {
        this.setQuery({
            ...query, status: { $eq: enum_1.AccountStatusEnum.ARCHIVE }
        });
    }
    if (!update.status && query.paranoid !== false) {
        this.setQuery({
            ...query, status: { $ne: enum_1.AccountStatusEnum.ARCHIVE }
        });
    }
    this.setUpdate({
        ...this.getUpdate(),
        ...(update.status ? { changeStatusAt: new Date() } : {})
    });
});
UserSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], async function () {
    const query = this.getFilter();
    if (!query.force) {
        this.setQuery({
            ...query, status: { $eq: enum_1.AccountStatusEnum.ARCHIVE }
        });
    }
});
exports.UserModel = mongoose_1.default.models.User || mongoose_1.default.model('User', UserSchema);
