import { BadRequestException, NotFoundException } from "../../common/exception"
import { IPaginate, IPost } from "../../common/interface"
import { CommentRepository, FollowRepository, NotificationRepository, PostRepository, UserRepository } from "../../common/repository"
import { cacheService, CacheService, cloudService, CloudService, notificationFCMService, NotificationFCMService, tokenService, TokenService } from "../../common/service"
import { IFile } from "../../common/types"
import { createOtp } from "../../common/utils/email"
import { HPost, HUser } from "../../DB/model"
import { createPostDTO, listPostDTO, postByIdDTO, postReactionDTO, updatePostDTO } from "./dto"
import { toObjectId } from './../../common/utils/objectId';
import { PrivacyEnum } from "../../common/enum"

export class PostService {
    private readonly userRepository: UserRepository
    private readonly followRepository: FollowRepository
    private readonly postRepository: PostRepository
    private readonly commentRepository: CommentRepository
    private readonly casheService: CacheService
    private readonly tokenService: TokenService
    private readonly cloudService: CloudService
    private notificationFCMService: NotificationFCMService
    private readonly notificationRepository: NotificationRepository


    constructor() {
        this.userRepository = new UserRepository()
        this.followRepository = new FollowRepository()
        this.postRepository = new PostRepository()
        this.commentRepository = new CommentRepository()
        this.notificationRepository = new NotificationRepository()
        this.casheService = cacheService
        this.tokenService = tokenService
        this.cloudService = cloudService
        this.notificationFCMService = notificationFCMService
    }

    public getPrivcy(user: HUser) {
        return {
            $or: [
                { privacy: PrivacyEnum.PUBLIC },
                { privacy: PrivacyEnum.PRIVATE, createdBy: user._id },
                { privacy: PrivacyEnum.FRIENDS, createdBy: { $in: [user._id, ...(user.friends ?? [])] } }
            ]
        }
    }

    async getPost(postId: string, user: HUser): Promise<HPost> {
        const post = await this.postRepository.findOne({
            filter: {
                _id: toObjectId(postId),
                ...this.getPrivcy(user)
            },
            options: {
                populate: [{
                    path: "comments",
                    match: { commentId: { $exists: false } },
                    populate: [{ path: "replies", populate: [{ path: "replies" }] }]
                }]
            }
        })
        if (!post) { throw new NotFoundException(' Invalid Post') }
        return post
    }

    async getPostById({ postId }: postByIdDTO['params'], user: HUser): Promise<IPost> {
        const post = await this.postRepository.findOne({
            filter: { _id: postId, ...this.getPrivcy(user) },
            options: {
                populate: [{
                    path: "comments",
                    match: { commentId: { $exists: false } },
                    populate: [{ path: "replies", populate: [{ path: "replies" }] }]
                }]
            }
        })
        if (!post) { throw new NotFoundException(' Invalid Post Id') }
        return post.toJSON()
    }

    async list(user: HUser, { page, limit, search }: listPostDTO['query']): Promise<IPaginate<IPost>> {
        return await this.postRepository.paginate({
            filter: this.getPrivcy(user),
            limit,
            page,
            options: {
                populate: [{
                    path: "comments",
                    match: { commentId: { $exists: false } },
                    populate: [{ path: "replies", populate: [{ path: "replies" }] }]
                }]
            }
        })
    }

    async myPosts(user: HUser, { page, limit }: listPostDTO['query']): Promise<IPaginate<IPost>> {
        return await this.postRepository.paginate({
            filter: { createdBy: user._id },
            limit,
            page,
            options: {
                populate: [{
                    path: "comments",
                    match: { commentId: { $exists: false } },
                    populate: [{ path: "replies", populate: [{ path: "replies" }] }]
                }]
            }
        })
    }

    async createPost({ allowShare, privacy, content, mentions }: createPostDTO['body'], user: HUser, files?: IFile[]): Promise<IPost> {

        const folderId = createOtp()

        let attachments: string[] = []

        if (mentions?.length && ((await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length)) {
            throw new NotFoundException(" some mention not found")
        }

        if (files?.length) {
            attachments = await this.cloudService.uploadAssets({ files, path: `Post/${folderId}` })
        }

        const post = await this.postRepository.createOne({
            data: {
                folderId,
                allowShare,
                attachments,
                content,
                createdBy: user._id,
                mentions,
                privacy
            }
        })


        if (mentions?.length) {
            await Promise.allSettled(
                mentions.map(async (id) => {

                    const tokens = await this.notificationFCMService.getFCMs({ userId: id })
                    if (!tokens.length) {
                        return
                    }

                    await this.notificationFCMService.sendNotifications({
                        tokens,
                        notification: {
                            title: 'New Mention for you',
                            body: `${user._id} mentions you `
                        }
                    })
                })
            )
        }

        return post.toJSON()
    }

    async updatePost({ postId }: updatePostDTO['params'], { allowShare, content, mentions = [], privacy, removeAttachments = [], removeMentions = [] }: updatePostDTO['body'], user: HUser, files: IFile[] = []): Promise<IPost> {

        if (mentions?.length && ((await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length)) {
            throw new NotFoundException(" some mention not found")
        }

        const post = await this.postRepository.findOne({ filter: { _id: postId, createdBy: user._id } })
        if (!post) { throw new NotFoundException(' Invalid Post Id') }

        removeAttachments = removeAttachments.filter(ele => post.attachments.includes(ele))

        const postAttachmentsLength = post.attachments.length + files.length - removeAttachments.length
        if (postAttachmentsLength > 3) {
            throw new BadRequestException('Can not exceed than 3 files')
        }

        const postContent = content ?? post.content
        if (!postContent.length && postAttachmentsLength < 1) {
            throw new BadRequestException('Post is empty and it must has content')
        }

        let newAttachments: string[] = []
        if (files.length) {
            newAttachments = await this.cloudService.uploadAssets({ files, path: `Post/${post.folderId}` })
        }

        const updatedpost = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                createdBy: user._id,
                $expr: {
                    $lte: [
                        {
                            $size: {
                                $setUnion: [
                                    {
                                        $setDifference: [
                                            "$attachments",
                                            removeAttachments
                                        ]
                                    },
                                    newAttachments
                                ]
                            }
                        },
                        3
                    ]
                }
            },
            update: [
                {
                    $set: {
                        content: postContent,
                        privacy: privacy ?? post.privacy,
                        allowShare: allowShare ?? post.allowShare,
                        mentions: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        "$mentions",
                                        removeMentions.map(ele => toObjectId(ele))
                                    ]
                                },
                                mentions.map(ele => toObjectId(ele))
                            ]
                        },
                        attachments: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        "$attachments",
                                        removeAttachments
                                    ]
                                },
                                newAttachments
                            ]
                        }
                    }
                }
            ]
        })

        if (!updatedpost) {
            if (newAttachments?.length) {
                await this.cloudService.deleteAssets({ Keys: newAttachments })
            }
            throw new NotFoundException('Invalid post')
        }

        if (removeAttachments?.length) {
            await this.cloudService.deleteAssets({ Keys: removeAttachments })
        }

        return updatedpost.toJSON()
    }

    // async react({ postId }: postReactionDTO['params'], { emoji }: postReactionDTO['body'], user: HUser): Promise<IPost> {

    //     const post = await this.postRepository.findOneAndUpdate({
    //         filter: {
    //             _id: postId,
    //             ...this.getPrivcy(user),
    //             "reactions.createdBy": { $ne: user._id }
    //         },
    //         update: {
    //             $addToSet: {
    //                 reactions: { createdBy: user._id, emoji }
    //             }
    //         }
    //     })

    //     if (!post) {
    //         throw new NotFoundException("Invalid Post")
    //     }

    //     return post.toJSON()
    // }

    async removeReact({ postId }: postReactionDTO['params'], { emoji }: postReactionDTO['body'], user: HUser): Promise<IPost> {

        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                ...this.getPrivcy(user),
                "reactions.createdBy": user._id,
                "reactions.emoji": emoji
            },
            update: {
                $pull: {
                    reactions: { createdBy: user._id }
                }
            }
        })

        if (!post) {
            throw new NotFoundException("Invalid Post")
        }

        return post.toJSON()
    }

    async changeReact({ postId }: postReactionDTO['params'], { emoji }: postReactionDTO['body'], user: HUser): Promise<IPost> {

        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                ...this.getPrivcy(user),
                "reactions.createdBy": user._id,
                "reactions.emoji": { $ne: emoji }
            },
            update: {
                "reactions.$.emoji": emoji
            }
        })

        if (!post) {
            throw new NotFoundException("Invalid Post")
        }

        return post.toJSON()
    }

    // async react({ postId }: postReactionDTO['params'], { emoji }: postReactionDTO['body'], user: HUser): Promise<IPost> {

    //     const post = await this.postRepository.findOne({
    //         filter: {
    //             _id: postId,
    //             ...this.getPrivcy(user),
    //         }
    //     })
    //     if (!post) {
    //         throw new NotFoundException("Invalid Post Id !!!!!!!!!")
    //     }

    //     let extraFilter = {}
    //     let update = {}
    //     let isMatch = false

    //     for (const reaaction of post.reactions || []) {
    //         if (reaaction.createdBy.toString() == user._id.toString()) {
    //             if (reaaction.emoji == emoji) {
    //                 extraFilter = {
    //                     "reactions.createdBy": user._id,
    //                     "reactions.emoji": emoji
    //                 }
    //                 update = {
    //                     $pull: {
    //                         reactions: { createdBy: user._id }

    //                     }
    //                 }
    //             } else {
    //                 extraFilter = {
    //                     "reactions.createdBy": user._id,
    //                     "reactions.emoji": { $ne: emoji }
    //                 }
    //                 update = {
    //                     "reactions.$.emoji": emoji
    //                 }
    //             }
    //             isMatch = true
    //             break
    //         }

    //     }

    //     if (!isMatch) {
    //         extraFilter = {
    //             "reactions.createdBy": { $ne: user._id }
    //         }
    //         update = {
    //             $addToSet: {
    //                 reactions: { createdBy: user._id, emoji }
    //             }
    //         }
    //     }

    //     const updatedPost = await this.postRepository.findOneAndUpdate({
    //         filter: {
    //             _id: postId,
    //             ...this.getPrivcy(user),
    //             ...extraFilter
    //         },
    //         update
    //     })
    //     if (!updatedPost) {
    //         throw new NotFoundException("Invalid Post Id")
    //     }

    //     return updatedPost.toJSON()
    // }

    async react({ postId }: postReactionDTO['params'], { emoji }: postReactionDTO['body'], user: HUser): Promise<IPost> {

        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                ...this.getPrivcy(user),
            },
            update: [
                {
                    $set: {
                        reactions: {
                            $let: {
                                vars: {
                                    userReactions: {
                                        $filter: {
                                            input: "$reactions",
                                            as: "item",
                                            cond: { $eq: ["$$item.createdBy", user._id] }
                                        }
                                    }// return document as [] || [{}]
                                },
                                in: {
                                    $cond: [
                                        { $gt: [{ $size: "$$userReactions" }, 0] },
                                        //  [{}] if true then check
                                        {
                                            $cond: [
                                                { $eq: [{ $first: "$$userReactions.emoji" }, emoji] },
                                                //if same reaction then delete
                                                {
                                                    $filter: {
                                                        input: "$reactions",
                                                        as: "item",
                                                        cond: { $ne: ["$$item.createdBy", user._id] }
                                                    }
                                                },
                                                //else change
                                                {
                                                    $map: {
                                                        input: "$reactions",
                                                        as: "item",
                                                        in: {
                                                            $cond: [
                                                                { $eq: ["$$item.createdBy", user._id] },
                                                                {
                                                                    $mergeObjects: [
                                                                        "$$item",
                                                                        {
                                                                            emoji,
                                                                            updatedAt: "$$NOW"
                                                                        }
                                                                    ]
                                                                },
                                                                "$$item"
                                                            ]
                                                        }
                                                    }
                                                }
                                            ]
                                        },
                                        // [] if not then add reaction 
                                        {
                                            $concatArrays: [
                                                "$reactions",
                                                [
                                                    {
                                                        createdBy: user._id,
                                                        emoji,
                                                        updatedAt: "$$NOW",
                                                        createdAt: "$$NOW"
                                                    }
                                                ]
                                            ]
                                        }
                                    ]
                                }
                            }
                        }
                    }
                }
            ]
        })
        if (!post) {
            throw new NotFoundException("Invalid Post Id !!!!!!!!!")
        }

        return post.toJSON()
    }

    async hardDeletePost({ postId }: postByIdDTO['params'], user: HUser): Promise<string> {

        const post = await this.postRepository.findOneAndDelete({
            filter: { _id: postId, createdBy: user._id }
        })
        if (!post) { throw new NotFoundException("Invalid Post Id") }

        const comments = await this.commentRepository.find({ filter: { postId, paranoid: false } })
        const commentIds = comments.map(comment => comment._id)

        await Promise.allSettled([
            this.commentRepository.deleteMany({ filter: { postId } }),
            this.notificationRepository.deleteMany({ filter: { target_id: { $in: commentIds } } }),
            this.cloudService.deleteFolderByPrefix({ Prefix: `Post/${post.folderId}/` })
        ])

        return 'Post Deleted Successfully'
    }

    async softDeletePost({ postId }: postByIdDTO['params'], user: HUser): Promise<string> {

        const post = await this.postRepository.findOneAndUpdate({
            filter: { _id: postId, createdBy: user._id },
            update: { deletedAt: new Date() }
        })
        if (!post) { throw new NotFoundException("Invalid Post Id") }

        const comments = await this.commentRepository.find({ filter: { postId } })
        const commentIds = comments.map(comment => comment._id)

        await Promise.allSettled([
            this.commentRepository.updateMany({
                filter: { postId },
                update: { deletedAt: new Date() }
            }),
            this.notificationRepository.updateMany({
                filter: { target_id: { $in: commentIds } },
                update: { deletedAt: new Date() }
            })
        ])

        return 'Post Deleted Successfully'
    }

}

export default new PostService()


