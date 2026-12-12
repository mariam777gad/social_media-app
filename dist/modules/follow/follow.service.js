"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FollowService = void 0;
const enum_1 = require("../../common/enum");
const exception_1 = require("../../common/exception");
const repository_1 = require("../../common/repository");
const service_1 = require("../../common/service");
const utils_1 = require("../../common/utils");
const notification_service_1 = __importDefault(require("../notification/notification.service"));
class FollowService {
    userRepository;
    followRepository;
    notificationService;
    casheService;
    tokenService;
    cloudService;
    notificationFCMService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.followRepository = new repository_1.FollowRepository();
        this.notificationService = notification_service_1.default;
        this.casheService = service_1.cacheService;
        this.tokenService = service_1.tokenService;
        this.cloudService = service_1.cloudService;
        this.notificationFCMService = service_1.notificationFCMService;
    }
    async followUser(user, { followingId }) {
        if (user._id.toString() === followingId.toString()) {
            throw new exception_1.BadRequestException("You cannot follow yourself");
        }
        const followingUser = await this.userRepository.findOne({
            filter: {
                _id: (0, utils_1.toObjectId)(followingId)
            }
        });
        if (!followingUser) {
            throw new exception_1.NotFoundException("User not found");
        }
        const existingFollow = await this.followRepository.findOne({
            filter: {
                follower_id: user._id,
                following_id: (0, utils_1.toObjectId)(followingId)
            }
        });
        if (existingFollow) {
            throw new exception_1.ConflictException("Follow relationship already exists");
        }
        const status = followingUser.isPrivate === true ? enum_1.FollowStatusEnum.PENDING : enum_1.FollowStatusEnum.ACCEPTED;
        const follow = await this.followRepository.create({
            data: {
                follower_id: user._id,
                following_id: (0, utils_1.toObjectId)(followingId),
                status
            }
        });
        await Promise.allSettled([
            this.notificationService.createNotification({
                recipient_id: followingId,
                type: status === enum_1.FollowStatusEnum.PENDING ? enum_1.NotificationTypeEnum.FRIEND_REQUEST : enum_1.NotificationTypeEnum.FOLLOW,
                target_id: follow.id
            }, user),
            this.notificationFCMService.sendNotifications({
                tokens: await this.notificationFCMService.getFCMs({ userId: followingUser._id.toString() }),
                notification: {
                    title: 'Follow Notifiction ',
                    body: `${user._id} starts following you`
                }
            })
        ]);
        return {
            message: status === enum_1.FollowStatusEnum.PENDING ? "Follow request sent successfully" : "User followed successfully",
            follow
        };
    }
    async unfollowUser(user, { followingId }) {
        const follow = await this.followRepository.findOneAndDelete({
            filter: {
                follower_id: user._id,
                following_id: (0, utils_1.toObjectId)(followingId)
            }
        });
        if (!follow) {
            throw new exception_1.NotFoundException("Follow relationship not found");
        }
        return "Unfollowed successfully";
    }
    async manageFollowRequest(user, { followId }, { action }) {
        if (action === enum_1.FollowStatusEnum.REJECTED) {
            const follow = await this.followRepository.findOneAndDelete({
                filter: {
                    _id: (0, utils_1.toObjectId)(followId),
                    following_id: user._id,
                    status: enum_1.FollowStatusEnum.PENDING
                }
            });
            if (!follow) {
                throw new exception_1.NotFoundException("Follow request not found");
            }
            return "Follow request rejected successfully";
        }
        const follow = await this.followRepository.findOneAndUpdate({
            filter: {
                _id: (0, utils_1.toObjectId)(followId),
                following_id: user._id,
                status: enum_1.FollowStatusEnum.PENDING
            },
            update: {
                status: enum_1.FollowStatusEnum.ACCEPTED
            }
        });
        if (!follow) {
            throw new exception_1.NotFoundException("follow request not found");
        }
        await Promise.allSettled([
            this.notificationService.createNotification({
                recipient_id: (follow.follower_id).toString(),
                type: enum_1.NotificationTypeEnum.FRIEND_REQUEST,
                target_id: follow.id
            }, user),
            this.notificationFCMService.sendNotifications({
                tokens: await this.notificationFCMService.getFCMs({ userId: follow.follower_id.toString() }),
                notification: {
                    title: 'Follow Notifiction ',
                    body: `${user._id} accept your following request`
                }
            })
        ]);
        return "Follow request accepted successfully";
    }
    async getMyFollowing(user) {
        return await this.followRepository.paginate({
            filter: {
                follower_id: user._id,
                status: enum_1.FollowStatusEnum.ACCEPTED
            },
            page: 1,
            limit: 5,
            options: {
                populate: [
                    {
                        path: "following_id",
                        select: "userName profilePic privacy"
                    }
                ]
            }
        });
    }
    async getMyFollowers(user) {
        return await this.followRepository.paginate({
            filter: {
                following_id: user._id,
                status: enum_1.FollowStatusEnum.ACCEPTED
            },
            page: 1,
            limit: 5,
            options: {
                populate: [
                    {
                        path: "follower_id",
                        select: "userName profilePic privacy"
                    }
                ]
            }
        });
    }
    async canViewUserLists(user, targetUser) {
        if (user._id.toString() === targetUser._id.toString()) {
            return true;
        }
        if (targetUser.isPrivate) {
            return true;
        }
        const follow = await this.followRepository.findOne({
            filter: {
                follower_id: user._id,
                following_id: targetUser._id,
                status: enum_1.FollowStatusEnum.ACCEPTED
            }
        });
        if (follow) {
            return true;
        }
        return false;
    }
    async getUserFollowing(user, { userId }) {
        const targetUser = await this.userRepository.findOne({
            filter: {
                _id: (0, utils_1.toObjectId)(userId)
            }
        });
        if (!targetUser) {
            throw new exception_1.NotFoundException("User not found");
        }
        const allowed = await this.canViewUserLists(user, targetUser);
        if (!allowed) {
            throw new exception_1.ForbiddenException("You are not allowed to view this user's following");
        }
        return await this.followRepository.paginate({
            filter: {
                follower_id: targetUser._id,
                status: enum_1.FollowStatusEnum.ACCEPTED
            },
            page: 1,
            limit: 5,
            options: {
                populate: [
                    {
                        path: "following_id",
                        select: "userName profilePic privacy"
                    }
                ]
            }
        });
    }
    async getUserFollowers(user, { userId, }) {
        const targetUser = await this.userRepository.findOne({
            filter: {
                _id: (0, utils_1.toObjectId)(userId)
            }
        });
        if (!targetUser) {
            throw new exception_1.NotFoundException("User not found");
        }
        const allowed = await this.canViewUserLists(user, targetUser);
        if (!allowed) {
            throw new exception_1.ForbiddenException("You are not allowed to view this user's followers");
        }
        return await this.followRepository.paginate({
            filter: {
                following_id: targetUser._id,
                status: enum_1.FollowStatusEnum.ACCEPTED
            },
            page: 1,
            limit: 5,
            options: {
                populate: [
                    {
                        path: "follower_id",
                        select: "userName profilePic privacy"
                    }
                ]
            }
        });
    }
}
exports.FollowService = FollowService;
exports.default = new FollowService();
