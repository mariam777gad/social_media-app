import { FriendRequestRepository, UserRepository } from "../../common/repository";
import { CacheService, cacheService, notificationFCMService, NotificationFCMService, TokenService, tokenService } from '../../common/service';
import { OAuth2Client } from "google-auth-library";
import { acceptFriendRequestDTO, friendRequestDTO, unfriendDTO } from "./dto";
import { HUser } from "../../DB/model";
import { ConflictException, NotFoundException } from "../../common/exception";
import { IFriendRequest, IPaginate, IUser, UserId } from "../../common/interface";
import { FriendRequestEnum } from "../../common/enum";

export class FriendService {

    private userRepository: UserRepository
    private friendRequestRepository: FriendRequestRepository
    private cacheService: CacheService
    private tokenService: TokenService
    private client: OAuth2Client;
    private notificationFCMService: NotificationFCMService

    constructor() {
        this.userRepository = new UserRepository()
        this.friendRequestRepository = new FriendRequestRepository()
        this.cacheService = cacheService
        this.tokenService = tokenService
        this.client = new OAuth2Client()
        this.notificationFCMService = notificationFCMService
    }


    private checkNotTheUser(receiverId: string, userId: UserId) {
        if (receiverId.toString() === userId.toString()) {
            throw new ConflictException('You cannot send a friend request to yourself')
        }
        return true
    }

    private async isBlocked(userId: UserId, targetId: string): Promise<boolean> {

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
        })

        if (blocked) {
            throw new ConflictException('Cannot send friend request to this user ')
        }

        return true
    }

    private async isFriend(userId: UserId, targetId: string): Promise<boolean> {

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
        })

        if (friendship) {
            throw new ConflictException('You are already friends')
        }

        return true
    }

    async friendRequest({ receiverId, note }: friendRequestDTO, user: HUser): Promise<IFriendRequest> {

        this.checkNotTheUser(receiverId, user._id)

        const receiverExists = await this.userRepository.findOne({
            filter: { _id: receiverId }
        })

        if (!receiverExists) {
            throw new NotFoundException('Receiver does not exist')
        }

        const requestExist = await this.friendRequestRepository.findOne({
            filter: {
                senderId: { $in: [user.id, receiverId] },
                receiverId: { $in: [user.id, receiverId] },
            }
        })

        if (requestExist) {
            throw new ConflictException('Friend request already exists')
        }

        await this.isBlocked(user._id, receiverId)

        await this.isFriend(user._id, receiverId)


        const request = await this.friendRequestRepository.create({
            data: {
                senderId: user.id,
                receiverId: receiverExists._id,
                note
            }
        })

        await this.notificationFCMService.sendNotifications({
            tokens: await this.notificationFCMService.getFCMs({ userId: receiverExists._id.toString() }),
            notification: {
                title: 'Friend accepted ',
                body: `${user._id} send you a friend request `
            }
        })

        return request.toJSON()
    }

    async acceptFriendRequest({ friendRequestId }: acceptFriendRequestDTO, user: HUser): Promise<IFriendRequest> {

        const request = await this.friendRequestRepository.findOne({
            filter: {
                _id: friendRequestId,
                status: FriendRequestEnum.PENDING,
                receiverId: user.id
            }
        })

        if (!request) {
            throw new NotFoundException('Friend request not found')
        }

        await this.isBlocked(user._id, request.senderId.toString())

        await this.isFriend(user._id, request.senderId.toString())

        const requestUpadte = await this.friendRequestRepository.updateOne({
            filter: {
                _id: friendRequestId,
                status: FriendRequestEnum.PENDING,
                receiverId: user.id
            },
            update: { status: FriendRequestEnum.ACCEPTED }
        })

        await Promise.all([
            this.userRepository.updateOne({
                filter: { _id: request.senderId },
                update: { $addToSet: { friends: request.receiverId } }
            }),
            this.userRepository.updateOne({
                filter: { _id: request.receiverId },
                update: { $addToSet: { friends: request.senderId } }
            })
        ])

        await this.notificationFCMService.sendNotifications({
            tokens: await this.notificationFCMService.getFCMs({ userId: request.senderId.toString() }),
            notification: {
                title: 'Friend request accepted ',
                body: `${user._id} accepted your friend request `
            }
        })

        return request.toJSON()
    }

    async cancelFriendRequest({ friendRequestId }: acceptFriendRequestDTO, user: HUser): Promise<IFriendRequest> {

        const request = await this.friendRequestRepository.findOneAndDelete({
            filter: {
                _id: friendRequestId,
                status: FriendRequestEnum.PENDING,
                $or: [
                    { senderId: user.id },
                    { receiverId: user.id }
                ]
            },
        })

        if (!request) {
            throw new NotFoundException('Friend request not found')
        }

        return request.toJSON()
    }

    async getMyFriends(user: HUser): Promise<IPaginate<IUser>> {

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
        })
    }

    async unfriend({ receiverId }: unfriendDTO, user: HUser): Promise<string> {

        this.checkNotTheUser(receiverId, user._id)

        const friendExists = await this.userRepository.findOne({
            filter: {
                _id: receiverId,
                friends: user._id
            }
        })

        if (!friendExists) {
            throw new NotFoundException('Friend not found')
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
        ])

        return 'Friend removed from friends list successfully'

    }

    async blockUser({ receiverId }: { receiverId: string }, user: HUser): Promise<string> {

        this.checkNotTheUser(receiverId, user._id)

        const receiverExists = await this.userRepository.findOne({
            filter: {
                _id: receiverId
            }
        })

        if (!receiverExists) {
            throw new NotFoundException('User not found')
        }

        const myBlock = await this.userRepository.findOne({
            filter: {
                _id: user._id,
                blockedUsers: receiverExists._id
            }
        })

        if (myBlock) {
            throw new ConflictException('User already blocked')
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
        ])

        //delete friend request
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
        })

        return 'User blocked successfully'
    }

    async unblockUser({ receiverId }: { receiverId: string }, user: HUser): Promise<string> {

        const blockedUser = await this.userRepository.findOne({
            filter: {
                _id: user._id,
                blockedUsers: receiverId
            }
        })

        if (!blockedUser) {
            throw new NotFoundException('Blocked user not found')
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
        })

        return 'User unblocked successfully'
    }

}

export default new FriendService()