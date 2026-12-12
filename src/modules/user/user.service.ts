import { NotFoundException } from "../../common/exception"
import { IPaginate, IUser } from "../../common/interface"
import { FollowRepository, UserRepository } from "../../common/repository"
import { encryption } from "../../common/security"
import { cacheService, CacheService, cloudService, CloudService, tokenService, TokenService } from "../../common/service"
import { IFile } from "../../common/types"
import { toObjectId } from "../../common/utils"
import { HUser } from "../../DB/model"

export class UserService {
    private readonly userRepository: UserRepository
    private readonly followRepository: FollowRepository
    private readonly casheService: CacheService
    private readonly tokenService: TokenService
    private readonly cloudService: CloudService
    constructor() {
        this.userRepository = new UserRepository()
        this.followRepository = new FollowRepository()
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

    async getSuggestion(user: HUser): Promise<IPaginate<IUser>> {

        const follows = await this.followRepository.find({
            filter: {
                follower_id: user._id,
            },
            projection: "following_id",
        });

        const userFollowing = follows.map((follow) =>
            follow.following_id
        );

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


