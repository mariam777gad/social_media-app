import { FollowStatusEnum, NotificationTypeEnum } from "../../common/enum"
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from "../../common/exception"
import { IFollow, IPaginate } from "../../common/interface"
import { FollowRepository, UserRepository } from "../../common/repository"
import { cacheService, CacheService, cloudService, CloudService, notificationFCMService, NotificationFCMService, tokenService, TokenService } from "../../common/service"
import { toObjectId } from "../../common/utils"
import { HUser } from "../../DB/model"
import notificationService, { NotificationService } from "../notification/notification.service"

export class FollowService {
    private readonly userRepository: UserRepository
    private readonly followRepository: FollowRepository
    private readonly notificationService: NotificationService
    private readonly casheService: CacheService
    private readonly tokenService: TokenService
    private readonly cloudService: CloudService
    private notificationFCMService: NotificationFCMService

    constructor() {
        this.userRepository = new UserRepository()
        this.followRepository = new FollowRepository()
        this.notificationService = notificationService
        this.casheService = cacheService
        this.tokenService = tokenService
        this.cloudService = cloudService
        this.notificationFCMService = notificationFCMService

    }

    async followUser(user: HUser, { followingId }: { followingId: string }): Promise<{ message: string; follow: IFollow }> {

        if (user._id.toString() === followingId.toString()) {
            throw new BadRequestException("You cannot follow yourself");
        }

        const followingUser = await this.userRepository.findOne({
            filter: {
                _id: toObjectId(followingId)
            }
        });

        if (!followingUser) {
            throw new NotFoundException("User not found");
        }

        const existingFollow = await this.followRepository.findOne({
            filter: {
                follower_id: user._id,
                following_id: toObjectId(followingId)
            }
        });

        if (existingFollow) {
            throw new ConflictException("Follow relationship already exists");
        }

        const status = followingUser.isPrivate === true ? FollowStatusEnum.PENDING : FollowStatusEnum.ACCEPTED;

        const follow = await this.followRepository.create({
            data: {
                follower_id: user._id,
                following_id: toObjectId(followingId),
                status
            }
        });

        await Promise.allSettled([

            this.notificationService.createNotification({
                recipient_id: followingId,
                type: status === FollowStatusEnum.PENDING ? NotificationTypeEnum.FRIEND_REQUEST : NotificationTypeEnum.FOLLOW,
                target_id: follow.id
            }, user),

            this.notificationFCMService.sendNotifications({
                tokens: await this.notificationFCMService.getFCMs({ userId: followingUser._id.toString() }),
                notification: {
                    title: 'Follow Notifiction ',
                    body: `${user._id} starts following you`
                }
            })
        ])

        return {
            message: status === FollowStatusEnum.PENDING ? "Follow request sent successfully" : "User followed successfully",
            follow
        };
    }

    async unfollowUser(user: HUser, { followingId }: { followingId: string }): Promise<string> {
        const follow = await this.followRepository.findOneAndDelete({
            filter: {
                follower_id: user._id,
                following_id: toObjectId(followingId)
            }
        });

        if (!follow) {
            throw new NotFoundException(
                "Follow relationship not found"
            );
        }

        return "Unfollowed successfully"
    }

    async manageFollowRequest(user: HUser, { followId }: { followId: string }, { action }: { action: FollowStatusEnum }): Promise<string> {
        if (action === FollowStatusEnum.REJECTED) {

            const follow = await this.followRepository.findOneAndDelete({
                filter: {
                    _id: toObjectId(followId),
                    following_id: user._id,
                    status: FollowStatusEnum.PENDING
                }
            });

            if (!follow) {
                throw new NotFoundException("Follow request not found");
            }

            return "Follow request rejected successfully"
        }

        const follow = await this.followRepository.findOneAndUpdate({
            filter: {
                _id: toObjectId(followId),
                following_id: user._id,
                status: FollowStatusEnum.PENDING
            },
            update: {
                status: FollowStatusEnum.ACCEPTED
            }
        });

        if (!follow) {
            throw new NotFoundException(
                "follow request not found"
            );
        }

        await Promise.allSettled([

            this.notificationService.createNotification({
                recipient_id: (follow.follower_id).toString(),
                type: NotificationTypeEnum.FRIEND_REQUEST,
                target_id: follow.id
            }, user),

            this.notificationFCMService.sendNotifications({
                tokens: await this.notificationFCMService.getFCMs({ userId: follow.follower_id.toString() }),
                notification: {
                    title: 'Follow Notifiction ',
                    body: `${user._id} accept your following request`
                }
            })
        ])

        return "Follow request accepted successfully"

    }

    async getMyFollowing(user: HUser): Promise<IPaginate<IFollow>> {
        return await this.followRepository.paginate({
            filter: {
                follower_id: user._id,
                status: FollowStatusEnum.ACCEPTED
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

    async getMyFollowers(user: HUser): Promise<IPaginate<IFollow>> {
        return await this.followRepository.paginate({
            filter: {
                following_id: user._id,
                status: FollowStatusEnum.ACCEPTED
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

    private async canViewUserLists(user: HUser, targetUser: HUser): Promise<boolean> {

        //me
        if (user._id.toString() === targetUser._id.toString()) {
            return true;
        }

        // Public account
        if (targetUser.isPrivate) {
            return true;
        }

        // Private account with follow
        const follow = await this.followRepository.findOne({
            filter: {
                follower_id: user._id,
                following_id: targetUser._id,
                status: FollowStatusEnum.ACCEPTED
            }
        });

        if (follow) {
            return true;
        }

        return false;
    }

    async getUserFollowing(user: HUser, { userId }: { userId: string; }): Promise<IPaginate<IFollow>> {
        const targetUser = await this.userRepository.findOne({
            filter: {
                _id: toObjectId(userId)
            }
        });

        if (!targetUser) {
            throw new NotFoundException("User not found");
        }

        // me | Puplic | Private whith follow
        const allowed = await this.canViewUserLists(user, targetUser);

        if (!allowed) {
            throw new ForbiddenException(
                "You are not allowed to view this user's following"
            );
        }

        return await this.followRepository.paginate({
            filter: {
                follower_id: targetUser._id,
                status: FollowStatusEnum.ACCEPTED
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

    async getUserFollowers(user: HUser, { userId, }: { userId: string }): Promise<IPaginate<IFollow>> {
        const targetUser = await this.userRepository.findOne({
            filter: {
                _id: toObjectId(userId)
            }
        });

        if (!targetUser) {
            throw new NotFoundException("User not found");
        }

        const allowed = await this.canViewUserLists(user, targetUser);

        if (!allowed) {
            throw new ForbiddenException(
                "You are not allowed to view this user's followers"
            );
        }

        return await this.followRepository.paginate({
            filter: {
                following_id: targetUser._id,
                status: FollowStatusEnum.ACCEPTED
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
export default new FollowService()


