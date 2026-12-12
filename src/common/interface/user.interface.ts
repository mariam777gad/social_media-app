import { AccountStatusEnum, GenderEnum, ProviderEnum, RoleEnum } from "../enum"
import mongoose from "mongoose"

export type UserId = mongoose.Types.ObjectId

export interface IUser {
    firstName: string;
    lastName: string;
    userName?: string;
    email: string;
    gender?: GenderEnum;
    password: string;
    DOB?: string;
    confirmEmail?: string;
    confirmPassword?: string;
    phone?: string;
    image?: string;
    coverImage?: string[];
    changeCredentialTime?: Date;
    role?: RoleEnum;
    provider?: ProviderEnum;
    isTwoFactorEnabled?: boolean;
    createdAt?: string;
    updatedAt?: string;
    isPrivate?: boolean;
    friends?: UserId[] | IUser[];
    status: AccountStatusEnum;
    blockedUsers?: UserId[] | IUser[];
    changeStatusAt: Date
}

