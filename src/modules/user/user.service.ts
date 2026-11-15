import { ConflictException, NotFoundException } from "../../common/exception"
import { IUser } from "../../common/interface"
import { UserRepository } from "../../common/repository"
import { encryption } from "../../common/security"
import { cacheService, CacheService, tokenService, TokenService } from "../../common/service"
import { toObjectId } from "../../common/utils"
import { HUser } from "../../DB/model"


export class UserService {
    private readonly userRepository: UserRepository
    private readonly casheService: CacheService
    private readonly tokenService: TokenService
    constructor() {
        this.userRepository = new UserRepository()
        this.casheService = cacheService
        this.tokenService = tokenService
    }

    async profile(account: HUser) {
        return account
    }

    async updateUserInfo(account: HUser, inputs: Partial<IUser>): Promise<IUser> {
        const { userName, firstName, lastName, DOB, gender, phone, image } = inputs
        const user = await this.userRepository.findByIdAndUpdate({
            id: toObjectId(account.id),
            update: {
                userName,
                firstName,
                lastName,
                DOB,
                gender,
                phone: phone ? await encryption(phone) : undefined,
                image
            },
            options: {
                projection: { password: 0 }
            }
        })
        if (!user) throw new NotFoundException('User Not Found')
        return user
    }

    async changeAccountPrivacy(account: HUser, inputs: Partial<IUser>): Promise<IUser> {
        const { isPrivate } = inputs
        const user = await this.userRepository.findByIdAndUpdate({
            id: toObjectId(account.id),
            update: { isPrivate },
            options: {
                projection: { password: 0 }
            }
        })
        if (!user) throw new NotFoundException('User Not Found')
        return user
    }

    async getUsers(user: HUser, { name, page, limit }: { name: string; page: number; limit: number }) {
        return await this.userRepository.paginate({
            filter: {
                _id: { $ne: user._id }, //not me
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
        })
    }

    async followUser(user: HUser, { followingId }: { followingId: string }): Promise<IUser> {

        if (user._id.toString() === followingId) {
            throw new ConflictException("You cannot follow yourself");
        }

        const targetUser = await this.userRepository.findById({ id: toObjectId(followingId) });
        if (!targetUser) {
            throw new NotFoundException("User not found");
        }

        await this.userRepository.findByIdAndUpdate({
            id: user._id,
            update: { $addToSet: { following: toObjectId(followingId) } },
        });

        const updatedFollowing = await this.userRepository.findByIdAndUpdate({
            id: toObjectId(followingId),
            update: { $addToSet: { followers: user._id } },
        });

        return updatedFollowing as IUser
    }

    async unfollowUser(user: HUser, { followingId }: { followingId: string }): Promise<IUser> {

        if (user._id.toString() === followingId) {
            throw new ConflictException("You can not unfollow yourself");
        }

        const targetUser = await this.userRepository.findById({ id: toObjectId(followingId) });
        if (!targetUser) {
            throw new NotFoundException("User not found");
        }

        await this.userRepository.findByIdAndUpdate({
            id: user._id,
            update: { $pull: { following: toObjectId(followingId) } },
        });

        const updatedTarget = await this.userRepository.findByIdAndUpdate({
            id: toObjectId(followingId),
            update: { $pull: { followers: user._id } },
        });

        return updatedTarget as IUser
    }

    async getSuggestion(user: HUser) {

        //me & following
        const following = [...(user.following ?? []), user._id]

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
        })
    }
}

export default new UserService()


