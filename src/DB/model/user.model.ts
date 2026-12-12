import mongoose, { HydratedDocument } from "mongoose";
import { AccountStatusEnum, GenderEnum, ProviderEnum, RoleEnum } from "../../common/enum";
import { IUser } from "../../common/interface";
import { hash, encryption } from "../../common/security";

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
    coverImage: [{
        type: String,
        ref: 'User'
    }],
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
    friends: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    status: {
        type: Number,
        enum: AccountStatusEnum,
        default: AccountStatusEnum.ACTIVE
    },
    blockedUsers: [{
        type: mongoose.Schema.Types.ObjectId,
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
})

UserSchema.virtual('userName').set(function (value) {
    const [firstName, lastName] = value?.split(' ')
    this.set({ firstName, lastName })
}).get(function () {
    return `${this.firstName} ${this.lastName}`
})

UserSchema.pre("save", async function () {

    if (this.isModified('password')) {
        this.password = await hash(this.password)
    }

    if (this.isModified('phone')) {
        this.phone = await encryption(this.phone as string)
    }

})

UserSchema.pre(["findOne", "find", 'countDocuments'], async function () {

    const query = this.getFilter()
    if (query.paranoid != false) {
        this.setQuery({
            ...query, status: { $ne: AccountStatusEnum.ARCHIVE }
        })
    }

})

UserSchema.pre(["updateOne", "updateMany", 'findOneAndUpdate'], async function () {

    const query = this.getFilter()
    const update = this.getUpdate() as HUser
    if (update.status === AccountStatusEnum.ARCHIVE) {
        this.setQuery({
            ...query, status: { $ne: AccountStatusEnum.ARCHIVE }
        })
    } else if (update.status === AccountStatusEnum.ACTIVE) {
        this.setQuery({
            ...query, status: { $eq: AccountStatusEnum.ARCHIVE }
        })
    }

    if (!update.status && query.paranoid !== false) {
        this.setQuery({
            ...query, status: { $ne: AccountStatusEnum.ARCHIVE }
        })
    }

    this.setUpdate({
        ...this.getUpdate(),
        ...(update.status ? { changeStatusAt: new Date() } : {})
    })

})

UserSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], async function () {

    const query = this.getFilter()

    if (!query.force) {
        this.setQuery({
            ...query, status: { $eq: AccountStatusEnum.ARCHIVE }
        })
    }

})

export const UserModel = mongoose.models.User || mongoose.model<IUser>('User', UserSchema)
export type HUser = HydratedDocument<IUser>