"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FriendService = void 0;
const repository_1 = require("../../common/repository");
const service_1 = require("../../common/service");
const google_auth_library_1 = require("google-auth-library");
const exception_1 = require("../../common/exception");
const enum_1 = require("../../common/enum");
class FriendService {
    userRepository;
    friendRequestRepository;
    cacheService;
    tokenService;
    client;
    notificationFCMService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.friendRequestRepository = new repository_1.FriendRequestRepository();
        this.cacheService = service_1.cacheService;
        this.tokenService = service_1.tokenService;
        this.client = new google_auth_library_1.OAuth2Client();
        this.notificationFCMService = service_1.notificationFCMService;
    }
    checkNotTheUser(receiverId, userId) {
        if (receiverId.toString() === userId.toString()) {
            throw new exception_1.ConflictException('You cannot send a friend request to yourself');
        }
        return true;
    }
    async isBlocked(userId, targetId) {
        const blocked = await this.userRepository.findOne({
            filter: {
                $or: [
                    {
                        _id: userId.toString(),
                        blockedUsers: targetId.toString()
                    },
                    {
                        _id: targetId.toString(),
                        blockedUsers: userId.toString()
                    }
                ]
            }
        });
        if (blocked) {
            throw new exception_1.ConflictException('Cannot send friend request to this user ');
        }
        return true;
    }
    async isFriend(userId, targetId) {
        const friendship = await this.userRepository.findOne({
            filter: {
                $or: [
                    {
                        _id: userId.toString(),
                        friends: targetId.toString()
                    },
                    {
                        _id: targetId.toString(),
                        friends: userId.toString()
                    }
                ]
            }
        });
        if (friendship) {
            throw new exception_1.ConflictException('You are already friends');
        }
        return true;
    }
    async friendRequest({ receiverId, note }, user) {
        this.checkNotTheUser(receiverId, user._id);
        const receiverExists = await this.userRepository.findOne({
            filter: { _id: receiverId }
        });
        if (!receiverExists) {
            throw new exception_1.NotFoundException('Receiver does not exist');
        }
        const requestExist = await this.friendRequestRepository.findOne({
            filter: {
                senderId: { $in: [user.id, receiverId] },
                receiverId: { $in: [user.id, receiverId] },
            }
        });
        if (requestExist) {
            throw new exception_1.ConflictException('Friend request already exists');
        }
        await this.isBlocked(user._id, receiverId);
        await this.isFriend(user._id, receiverId);
        const request = await this.friendRequestRepository.create({
            data: {
                senderId: user.id,
                receiverId: receiverExists._id,
                note
            }
        });
        await this.notificationFCMService.sendNotifications({
            tokens: await this.notificationFCMService.getFCMs({ userId: receiverExists._id.toString() }),
            notification: {
                title: 'Friend accepted ',
                body: `${user._id} send you a friend request `
            }
        });
        return request.toJSON();
    }
    async acceptFriendRequest({ friendRequestId }, user) {
        const request = await this.friendRequestRepository.findOne({
            filter: {
                _id: friendRequestId,
                status: enum_1.FriendRequestEnum.PENDING,
                receiverId: user.id
            }
        });
        if (!request) {
            throw new exception_1.NotFoundException('Friend request not found');
        }
        await this.isBlocked(user._id, request.senderId.toString());
        await this.isFriend(user._id, request.senderId.toString());
        const requestUpadte = await this.friendRequestRepository.updateOne({
            filter: {
                _id: friendRequestId,
                status: enum_1.FriendRequestEnum.PENDING,
                receiverId: user.id
            },
            update: { status: enum_1.FriendRequestEnum.ACCEPTED }
        });
        await Promise.all([
            this.userRepository.updateOne({
                filter: { _id: request.senderId },
                update: { $addToSet: { friends: request.receiverId } }
            }),
            this.userRepository.updateOne({
                filter: { _id: request.receiverId },
                update: { $addToSet: { friends: request.senderId } }
            })
        ]);
        await this.notificationFCMService.sendNotifications({
            tokens: await this.notificationFCMService.getFCMs({ userId: request.senderId.toString() }),
            notification: {
                title: 'Friend request accepted ',
                body: `${user._id} accepted your friend request `
            }
        });
        return request.toJSON();
    }
    async cancelFriendRequest({ friendRequestId }, user) {
        const request = await this.friendRequestRepository.findOneAndDelete({
            filter: {
                _id: friendRequestId,
                status: enum_1.FriendRequestEnum.PENDING,
                $or: [
                    { senderId: user.id },
                    { receiverId: user.id }
                ]
            },
        });
        if (!request) {
            throw new exception_1.NotFoundException('Friend request not found');
        }
        return request.toJSON();
    }
    async getMyFriends(user) {
        return await this.userRepository.paginate({
            filter: {
                _id: {
                    $in: user.friends ?? [],
                    $nin: user.blockedUsers ?? []
                },
                blockedUsers: {
                    $ne: user._id
                }
            },
            page: 1,
            limit: 5,
            options: {
                sort: {
                    createdAt: -1
                }
            }
        });
    }
    async unfriend({ receiverId }, user) {
        this.checkNotTheUser(receiverId, user._id);
        const friendExists = await this.userRepository.findOne({
            filter: {
                _id: receiverId,
                friends: user._id
            }
        });
        if (!friendExists) {
            throw new exception_1.NotFoundException('Friend not found');
        }
        await Promise.all([
            this.userRepository.updateOne({
                filter: {
                    _id: user._id
                },
                update: {
                    $pull: {
                        friends: friendExists._id
                    }
                }
            }),
            this.userRepository.updateOne({
                filter: {
                    _id: friendExists._id
                },
                update: {
                    $pull: {
                        friends: user._id
                    }
                }
            })
        ]);
        return 'Friend removed from friends list successfully';
    }
    async blockUser({ receiverId }, user) {
        this.checkNotTheUser(receiverId, user._id);
        const receiverExists = await this.userRepository.findOne({
            filter: {
                _id: receiverId
            }
        });
        if (!receiverExists) {
            throw new exception_1.NotFoundException('User not found');
        }
        const myBlock = await this.userRepository.findOne({
            filter: {
                _id: user._id,
                blockedUsers: receiverExists._id
            }
        });
        if (myBlock) {
            throw new exception_1.ConflictException('User already blocked');
        }
        await Promise.all([
            this.userRepository.updateOne({
                filter: {
                    _id: user._id
                },
                update: {
                    $addToSet: {
                        blockedUsers: receiverExists._id
                    },
                    $pull: {
                        friends: receiverExists._id
                    }
                }
            }),
            this.userRepository.updateOne({
                filter: {
                    _id: receiverExists._id
                },
                update: {
                    $pull: {
                        friends: user._id
                    }
                }
            })
        ]);
        await this.friendRequestRepository.deleteMany({
            filter: {
                $or: [
                    {
                        senderId: user._id,
                        receiverId: receiverExists._id
                    },
                    {
                        senderId: receiverExists._id,
                        receiverId: user._id
                    }
                ]
            }
        });
        return 'User blocked successfully';
    }
    async unblockUser({ receiverId }, user) {
        const blockedUser = await this.userRepository.findOne({
            filter: {
                _id: user._id,
                blockedUsers: receiverId
            }
        });
        if (!blockedUser) {
            throw new exception_1.NotFoundException('Blocked user not found');
        }
        await this.userRepository.updateOne({
            filter: {
                _id: user._id
            },
            update: {
                $pull: {
                    blockedUsers: receiverId
                }
            }
        });
        return 'User unblocked successfully';
    }
}
exports.FriendService = FriendService;
exports.default = new FriendService();
