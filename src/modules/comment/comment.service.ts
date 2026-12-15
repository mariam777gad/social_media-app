import { BadRequestException, NotFoundException } from "../../common/exception";
import { IComment, IPaginate } from "../../common/interface";
import { CommentRepository, FollowRepository, NotificationRepository, PostRepository, UserRepository } from "../../common/repository";
import { cacheService, CacheService, cloudService, CloudService, notificationFCMService, NotificationFCMService, tokenService, TokenService } from "../../common/service";
import { IFile } from "../../common/types";
import { createOtp } from "../../common/utils/email";
import { HUser } from "../../DB/model";
import { commentByIdDTO, createCommentDTO, listCommentDTO, reactionCommentDTO, replyCommentDTO, updateCommentDTO } from "./dto";
import postService, { PostService } from "../post/post.service.js";
import { toObjectId } from "../../common/utils";
import notificationService, { NotificationService } from "../notification/notification.service";
import { NotificationTypeEnum } from "../../common/enum";

export class CommentService {
    private readonly userRepository: UserRepository
    private readonly followRepository: FollowRepository
    private readonly postRepository: PostRepository
    private readonly commentRepository: CommentRepository
    private readonly notificationRepository: NotificationRepository
    private readonly casheService: CacheService
    private readonly tokenService: TokenService
    private readonly cloudService: CloudService
    private readonly notificationFCMService: NotificationFCMService
    private readonly postService: PostService
    private readonly notificationService: NotificationService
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
        this.postService = postService
        this.notificationService = notificationService
    }

    async createComment(user: HUser, { postId }: createCommentDTO['params'], { content, mentions }: createCommentDTO['body'], files?: IFile[]): Promise<IComment> {

        const post = await this.postService.getPost(postId, user)

        const folderId = createOtp()

        let attachments: string[] = []

        if (mentions?.length && ((await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length)) {
            throw new NotFoundException(" some mention not found")
        }

        if (files?.length) {
            attachments = await this.cloudService.uploadAssets({ files, path: `Post/${post.folderId}/Comments/${folderId}` })
        }

        const comment = await this.commentRepository.createOne({
            data: {
                postId,
                folderId,
                attachments,
                content,
                createdBy: user._id,
                mentions,

            }
        })

        await this.notificationService.createNotification({
            recipient_id: post.createdBy.toString(),
            type: NotificationTypeEnum.COMMENT,
            target_id: comment._id.toString()
        }, user)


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
                            body: `${user._id} mentions you in comment of post ${post._id}`
                        }
                    })
                })
            )
        }

        return comment.toJSON()
    }

    async replyComment(user: HUser, { postId, commentId }: replyCommentDTO['params'], { content, mentions }: replyCommentDTO['body'], files?: IFile[]): Promise<IComment> {

        const comment = await this.commentRepository.findOne({
            filter: { _id: commentId, postId },
            options: {
                populate: [{ path: "postId", match: { ...this.postService.getPrivcy(user) } }]
            }
        })
        if (!comment?.postId) { throw new NotFoundException(" Invalid Comment") }

        if (comment.commentId) throw new BadRequestException("Can't reply to a reply")
            
        const post = await this.postService.getPost(postId, user)

        const folderId = createOtp()

        let attachments: string[] = []

        if (mentions?.length && ((await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length)) {
            throw new NotFoundException(" some mention not found")
        }

        if (files?.length) {
            attachments = await this.cloudService.uploadAssets({ files, path: `Post/${post.folderId}/Comments/${folderId}` })
        }

        const reply = await this.commentRepository.createOne({
            data: {
                postId,
                commentId,
                folderId,
                attachments,
                content,
                createdBy: user._id,
                mentions,

            }
        })

        await this.notificationService.createNotification({
            recipient_id: comment.createdBy.toString(),
            type: NotificationTypeEnum.REPLY,
            target_id: reply._id.toString()
        }, user)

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
                            body: `${user._id} mentions you in comment of post ${post._id}`
                        }
                    })
                })
            )
        }

        return reply.toJSON()
    }

    async listComments(user: HUser, { postId }: listCommentDTO['params'], { limit, page }: listCommentDTO['query']): Promise<IPaginate<IComment>> {

        await this.postService.getPost(postId, user)

        return await this.commentRepository.paginate({
            filter: { postId, commentId: { $exists: false } },
            limit,
            page,
            options: {
                populate: [{
                    path: "replies",
                    populate: [{ path: "replies" }]
                }]
            }
        })
    }

    async updateComment(user: HUser, { postId, commentId }: updateCommentDTO['params'], { content, mentions = [], removeAttachments = [], removeMentions = [] }: updateCommentDTO['body'], files: IFile[] = []): Promise<IComment> {

        if (mentions?.length && ((await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length)) {
            throw new NotFoundException(" some mention not found")
        }

        const post = await this.postService.getPost(postId, user)

        const comment = await this.commentRepository.findOne({ filter: { _id: commentId, postId, createdBy: user._id } })
        if (!comment) { throw new NotFoundException(" Invalid Comment") }

        removeAttachments = removeAttachments.filter(ele => comment.attachments.includes(ele))

        const commentAttachmentsLength = comment.attachments.length + files.length - removeAttachments.length

        if (commentAttachmentsLength > 3) {
            throw new BadRequestException('Can not exceed than 3 files')
        }

        const commentContent = content ?? comment.content
        if (!commentContent.length && commentAttachmentsLength < 1) {
            throw new BadRequestException('Comment is empty and it must has content')
        }

        let newAttachments: string[] = []
        if (files.length) {
            newAttachments = await this.cloudService.uploadAssets({ files, path: `Post/${post.folderId}/Comments/${comment.folderId}` })
        }

        const updateComment = await this.commentRepository.findOneAndUpdate({
            filter: {
                _id: commentId,
                postId,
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
                        content: commentContent,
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

        if (!updateComment) {
            if (newAttachments?.length) {
                await this.cloudService.deleteAssets({ Keys: newAttachments })
            }
            throw new NotFoundException('Invalid comment')
        }

        if (removeAttachments?.length) {
            await this.cloudService.deleteAssets({ Keys: removeAttachments })
        }

        return updateComment.toJSON()
    }

    async react({ postId, commentId }: reactionCommentDTO['params'], { emoji }: reactionCommentDTO['body'], user: HUser): Promise<IComment> {

        await this.postService.getPost(postId, user)

        const comment = await this.commentRepository.findOneAndUpdate({
            filter: {
                _id: commentId,
                postId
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
        if (!comment) {
            throw new NotFoundException("Invalid comment Id !!!")
        }

        return comment.toJSON()
    }

    async getCommentById({ commentId, postId }: commentByIdDTO['params'], user: HUser): Promise<IComment> {
        const post = await this.postService.getPost(postId, user)

        const comment = await this.commentRepository.findOne({
            filter: {
                _id: commentId,
                postId,
            },
            options: {
                populate: [{ path: "replies", populate: [{ path: "replies" }] }]
            }

        })
        if (!comment) { throw new NotFoundException(" Ivalid Comment Id") }

        return comment.toJSON()
    }

    async hardDeleteComment({ postId, commentId }: commentByIdDTO['params'], user: HUser): Promise<string> {

        const post = await this.postService.getPost(postId, user)

        // comment owner & post owner can delete comment 
        const postOwner = post.createdBy.toString() === user._id.toString()

        const comment = await this.commentRepository.findOneAndDelete({
            filter: {
                _id: commentId,
                postId,
                ...(postOwner ? {} : { createdBy: user._id })
            }
        })
        if (!comment) { throw new NotFoundException(" Invalid Comment Id") }

        const Keys: string[] = [...comment.attachments]
        const deleteCommentIds: string[] = [comment._id.toString()]

        const replies = await this.commentRepository.find({ filter: { commentId, paranoid: false } })

        for (const reply of replies) {
            Keys.push(...reply.attachments)
            deleteCommentIds.push(reply._id.toString())
        }

        await this.commentRepository.deleteMany({ filter: { commentId } })
        await this.notificationService.deleteCommentNotifications(deleteCommentIds)

        if (Keys.length) {
            await this.cloudService.deleteAssets({ Keys })
        }

        return 'Comment Deleted Successfully'
    }

    async softDeleteComment({ postId, commentId }: commentByIdDTO['params'], user: HUser): Promise<string> {

        const post = await this.postService.getPost(postId, user)

        // comment owner & post owner can delete comment 
        const postOwner = post.createdBy.toString() === user._id.toString()

        const comment = await this.commentRepository.findOneAndUpdate({
            filter: {
                _id: commentId,
                postId,
                ...(postOwner ? {} : { createdBy: user._id })
            },
            update: { deletedAt: new Date() }
        })
        if (!comment) { throw new NotFoundException("Invalid Comment Id") }

        const replies = await this.commentRepository.find({ filter: { commentId } })
        const deletedCommentIds = [comment._id.toString(), ...replies.map(reply => reply._id.toString())]

        await this.commentRepository.updateMany({
            filter: { commentId },
            update: { deletedAt: new Date() }
        })

        await this.notificationRepository.updateMany({
            filter: { target_id: { $in: deletedCommentIds.map(id => toObjectId(id)) } },
            update: { deletedAt: new Date() }
        })
        return 'Comment Deleted Successfully'
    }
}

export const commentService = new CommentService()
