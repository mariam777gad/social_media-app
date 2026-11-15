"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const exception_1 = require("../../common/exception");
const repository_1 = require("../../common/repository");
const security_1 = require("../../common/security");
const service_1 = require("../../common/service");
const utils_1 = require("../../common/utils");
class UserService {
    userRepository;
    casheService;
    tokenService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.casheService = service_1.cacheService;
        this.tokenService = service_1.tokenService;
    }
    async profile(account) {
        return account;
    }
    async updateUserInfo(account, inputs) {
        const { userName, firstName, lastName, DOB, gender, phone, image } = inputs;
        const user = await this.userRepository.findByIdAndUpdate({
            id: (0, utils_1.toObjectId)(account.id),
            update: {
                userName,
                firstName,
                lastName,
                DOB,
                gender,
                phone: phone ? await (0, security_1.encryption)(phone) : undefined,
                image
            },
            options: {
                projection: { password: 0 }
            }
        });
        if (!user)
            throw new exception_1.NotFoundException('User Not Found');
        return user;
    }
    async changeAccountPrivacy(account, inputs) {
        const { isPrivate } = inputs;
        const user = await this.userRepository.findByIdAndUpdate({
            id: (0, utils_1.toObjectId)(account.id),
            update: { isPrivate },
            options: {
                projection: { password: 0 }
            }
        });
        if (!user)
            throw new exception_1.NotFoundException('User Not Found');
        return user;
    }
    async getUsers(user, { name, page, limit }) {
        return await this.userRepository.paginate({
            filter: {
                _id: { $ne: user._id },
                confirmEmail: { $exists: true },
                $or: [
                    { firstName: { $regex: name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }
                ],
            },
            page,
            limit,
            options: {
                sort: { createdAt: -1 },
                projection: { firstName: 1, lastName: 1, isPrivate: 1 },
            },
        });
    }
    async followUser(user, { followingId }) {
        if (user._id.toString() === followingId) {
            throw new exception_1.ConflictException("You cannot follow yourself");
        }
        const targetUser = await this.userRepository.findById({ id: (0, utils_1.toObjectId)(followingId) });
        if (!targetUser) {
            throw new exception_1.NotFoundException("User not found");
        }
        await this.userRepository.findByIdAndUpdate({
            id: user._id,
            update: { $addToSet: { following: (0, utils_1.toObjectId)(followingId) } },
        });
        const updatedFollowing = await this.userRepository.findByIdAndUpdate({
            id: (0, utils_1.toObjectId)(followingId),
            update: { $addToSet: { followers: user._id } },
        });
        return updatedFollowing;
    }
    async unfollowUser(user, { followingId }) {
        if (user._id.toString() === followingId) {
            throw new exception_1.ConflictException("You can not unfollow yourself");
        }
        const targetUser = await this.userRepository.findById({ id: (0, utils_1.toObjectId)(followingId) });
        if (!targetUser) {
            throw new exception_1.NotFoundException("User not found");
        }
        await this.userRepository.findByIdAndUpdate({
            id: user._id,
            update: { $pull: { following: (0, utils_1.toObjectId)(followingId) } },
        });
        const updatedTarget = await this.userRepository.findByIdAndUpdate({
            id: (0, utils_1.toObjectId)(followingId),
            update: { $pull: { followers: user._id } },
        });
        return updatedTarget;
    }
    async getSuggestion(user) {
        const following = [...(user.following ?? []), user._id];
        return await this.userRepository.paginate({
            filter: {
                _id: { $nin: following },
                confirmEmail: { $exists: true },
            },
            page: 1,
            limit: 5,
            options: {
                sort: { createdAt: -1 },
            },
        });
    }
}
exports.UserService = UserService;
exports.default = new UserService();
