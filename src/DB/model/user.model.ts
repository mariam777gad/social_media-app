import mongoose, { HydratedDocument } from "mongoose";
import { GenderEnum, ProviderEnum, RoleEnum } from "../../common/enum";
import { IUser } from "../../common/interface";

const UserSchema = new mongoose.Schema<IUser>({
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
        enum: GenderEnum,
        default: GenderEnum.MALE
    },
    password: {
        type: String,
        required: function (): boolean {
            return this.provider === ProviderEnum.SYSTEM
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
        enum: RoleEnum,
        default: RoleEnum.USER
    },
    provider: {
        type: Number,
        enum: ProviderEnum,
        default: ProviderEnum.SYSTEM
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
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    following: [{
        type: mongoose.Schema.Types.ObjectId,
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
})

UserSchema.virtual('userName').set(function (value) {
    const [firstName, lastName] = value?.split(' ')
    this.set({ firstName, lastName })
}).get(function () {
    return `${this.firstName} ${this.lastName}`
})


export const UserModel = mongoose.models.User || mongoose.model<IUser>('User', UserSchema)
export type HUser = HydratedDocument<IUser>