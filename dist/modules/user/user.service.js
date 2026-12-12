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
    followRepository;
    casheService;
    tokenService;
    cloudService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.followRepository = new repository_1.FollowRepository();
        this.casheService = service_1.cacheService;
        this.tokenService = service_1.tokenService;
        this.cloudService = service_1.cloudService;
    }
    async profile(account) {
        return account.toJSON();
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
        return user.toJSON();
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
        return user.toJSON();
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
    async getSuggestion(user) {
        const follows = await this.followRepository.find({
            filter: {
                follower_id: user._id,
            },
            projection: "following_id",
        });
        const userFollowing = follows.map((follow) => follow.following_id);
        return await this.userRepository.paginate({
            filter: {
                _id: {
                    $nin: [user._id, ...userFollowing],
                },
                confirmEmail: {
                    $exists: true,
                },
            },
            page: 1,
            limit: 5,
            options: {
                sort: {
                    createdAt: -1,
                },
            },
        });
    }
    async profileImage(file, user) {
        const oldImage = user.image;
        const { Key } = await this.cloudService.uploadLargeAsset({ file, path: `User/${user._id.toString()}/Profile` });
        user.image = Key;
        await user.save();
        if (oldImage?.length) {
            await this.cloudService.deleteAsset({ Key: oldImage });
        }
        return user.toJSON();
    }
    async profileCoverImages(files, user) {
        const oldCovers = user.coverImage || [];
        user.coverImage = await this.cloudService.uploadAssets({ files, path: `User/${user._id.toString()}/Profile/Cover` });
        await user.save();
        if (oldCovers?.length) {
            await this.cloudService.deleteAssets({ Keys: oldCovers });
        }
        return user.toJSON();
    }
    async deleteUserFolder(user) {
        await this.cloudService.deleteFolderByPrefix({ Prefix: `User/${user._id.toString()}` });
        user.image = '';
        user.coverImage = [];
        await user.save();
        return user.toJSON();
    }
    async preSignedURL({ ContentType, Originalname }, user) {
        const { Key, url } = await this.cloudService.createPreSignedUploadAssetLink({ ContentType, Originalname, path: `User/${user._id.toString()}/Profile` });
        return url;
    }
}
exports.UserService = UserService;
exports.default = new UserService();
