import { ConflictException, NotFoundException } from "../../common/exception"
import { IPaginate, IUser } from "../../common/interface"
import { UserRepository } from "../../common/repository"
import { encryption } from "../../common/security"
import { cacheService, CacheService, cloudService, CloudService, tokenService, TokenService } from "../../common/service"
import { IFile } from "../../common/types"
import { toObjectId } from "../../common/utils"
import { HUser } from "../../DB/model"

export class UserService {
    private readonly userRepository: UserRepository
    private readonly casheService: CacheService
    private readonly tokenService: TokenService
    private readonly cloudService: CloudService
    constructor() {
        this.userRepository = new UserRepository()
        this.casheService = cacheService
        this.tokenService = tokenService
        this.cloudService = cloudService
    }

    async profile(account: HUser): Promise<IUser> {
        return account.toJSON()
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
        return user.toJSON()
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
        return user.toJSON()
    }

    async getUsers(user: HUser, { name, page, limit }: { name: string; page: number; limit: number }): Promise<IPaginate<IUser>> {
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

    // async followUser(user: HUser, { followingId }: { followingId: string }): Promise<void> {

    //     if (user._id.toString() === followingId) {
    //         throw new ConflictException("You cannot follow yourself");
    //     }

    //     const targetUser = await this.userRepository.findById({ id: toObjectId(followingId) });
    //     if (!targetUser) {
    //         throw new NotFoundException("User not found");
    //     }

    //     await this.userRepository.findByIdAndUpdate({
    //         id: user._id,
    //         update: { $addToSet: { following: toObjectId(followingId) } },
    //     });

    //     const updatedFollowing = await this.userRepository.findByIdAndUpdate({
    //         id: toObjectId(followingId),
    //         update: { $addToSet: { followers: user._id } },
    //     });
    // }

    // async unfollowUser(user: HUser, { followingId }: { followingId: string }): Promise<void> {

    //     if (user._id.toString() === followingId) {
    //         throw new ConflictException("You can not unfollow yourself");
    //     }

    //     const targetUser = await this.userRepository.findById({ id: toObjectId(followingId) });
    //     if (!targetUser) {
    //         throw new NotFoundException("User not found");
    //     }

    //     await this.userRepository.findByIdAndUpdate({
    //         id: user._id,
    //         update: { $pull: { following: toObjectId(followingId) } },
    //     });

    //     const updatedTarget = await this.userRepository.findByIdAndUpdate({
    //         id: toObjectId(followingId),
    //         update: { $pull: { followers: user._id } },
    //     });
    // }

    async getSuggestion(user: HUser): Promise<IPaginate<IUser>> {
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

    async profileImage(file: IFile, user: HUser): Promise<IUser> {
        const oldImage = user.image
        const { Key } = await this.cloudService.uploadLargeAsset({ file, path: `User/${user._id.toString()}/Profile` })
        user.image = Key as string
        await user.save()
        if (oldImage?.length) {
            await this.cloudService.deleteAsset({ Key: oldImage })
        }
        return user.toJSON()
    }

    async profileCoverImages(files: IFile[], user: HUser): Promise<IUser> {
        const oldCovers = user.coverImage || []
        user.coverImage = await this.cloudService.uploadAssets({ files, path: `User/${user._id.toString()}/Profile/Cover` })
        await user.save()
        if (oldCovers?.length) {
            await this.cloudService.deleteAssets({ Keys: oldCovers })
        }
        return user.toJSON()
    }

    async deleteUserFolder(user: HUser): Promise<IUser> {
        await this.cloudService.deleteFolderByPrefix({ Prefix: `User/${user._id.toString()}` })
        user.image = ''
        user.coverImage = []
        await user.save()
        return user.toJSON()
    }

    async preSignedURL({ ContentType, Originalname }: { ContentType: string, Originalname: string }, user: HUser): Promise<string> {
        const { Key, url } = await this.cloudService.createPreSignedUploadAssetLink({ ContentType, Originalname, path: `User/${user._id.toString()}/Profile` })
        // user.image = Key as string
        // await user.save()
        return url
    }

}

export default new UserService()


