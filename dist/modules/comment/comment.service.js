"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.commentService = exports.CommentService = void 0;
const exception_1 = require("../../common/exception");
const repository_1 = require("../../common/repository");
const service_1 = require("../../common/service");
const email_1 = require("../../common/utils/email");
const post_service_js_1 = __importDefault(require("../post/post.service.js"));
const utils_1 = require("../../common/utils");
const notification_service_1 = __importDefault(require("../notification/notification.service"));
const enum_1 = require("../../common/enum");
class CommentService {
    userRepository;
    followRepository;
    postRepository;
    commentRepository;
    notificationRepository;
    casheService;
    tokenService;
    cloudService;
    notificationFCMService;
    postService;
    notificationService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.followRepository = new repository_1.FollowRepository();
        this.postRepository = new repository_1.PostRepository();
        this.commentRepository = new repository_1.CommentRepository();
        this.notificationRepository = new repository_1.NotificationRepository();
        this.casheService = service_1.cacheService;
        this.tokenService = service_1.tokenService;
        this.cloudService = service_1.cloudService;
        this.notificationFCMService = service_1.notificationFCMService;
        this.postService = post_service_js_1.default;
        this.notificationService = notification_service_1.default;
    }
    async createComment(user, { postId }, { content, mentions }, files) {
        const post = await this.postService.getPost(postId, user);
        const folderId = (0, email_1.createOtp)();
        let attachments = [];
        if (mentions?.length && ((await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length)) {
            throw new exception_1.NotFoundException(" some mention not found");
        }
        if (files?.length) {
            attachments = await this.cloudService.uploadAssets({ files, path: `Post/${post.folderId}/Comments/${folderId}` });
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
        });
        await this.notificationService.createNotification({
            recipient_id: post.createdBy.toString(),
            type: enum_1.NotificationTypeEnum.COMMENT,
            target_id: comment._id.toString()
        }, user);
        if (mentions?.length) {
            await Promise.allSettled(mentions.map(async (id) => {
                const tokens = await this.notificationFCMService.getFCMs({ userId: id });
                if (!tokens.length) {
                    return;
                }
                await this.notificationFCMService.sendNotifications({
                    tokens,
                    notification: {
                        title: 'New Mention for you',
                        body: `${user._id} mentions you in comment of post ${post._id}`
                    }
                });
            }));
        }
        return comment.toJSON();
    }
    async replyComment(user, { postId, commentId }, { content, mentions }, files) {
        const comment = await this.commentRepository.findOne({
            filter: { _id: commentId, postId },
            options: {
                populate: [{ path: "postId", match: { ...this.postService.getPrivcy(user) } }]
            }
        });
        if (!comment?.postId) {
            throw new exception_1.NotFoundException(" Invalid Comment");
        }
        if (comment.commentId)
            throw new exception_1.BadRequestException("Can't reply to a reply");
        const post = await this.postService.getPost(postId, user);
        const folderId = (0, email_1.createOtp)();
        let attachments = [];
        if (mentions?.length && ((await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length)) {
            throw new exception_1.NotFoundException(" some mention not found");
        }
        if (files?.length) {
            attachments = await this.cloudService.uploadAssets({ files, path: `Post/${post.folderId}/Comments/${folderId}` });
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
        });
        await this.notificationService.createNotification({
            recipient_id: comment.createdBy.toString(),
            type: enum_1.NotificationTypeEnum.REPLY,
            target_id: reply._id.toString()
        }, user);
        if (mentions?.length) {
            await Promise.allSettled(mentions.map(async (id) => {
                const tokens = await this.notificationFCMService.getFCMs({ userId: id });
                if (!tokens.length) {
                    return;
                }
                await this.notificationFCMService.sendNotifications({
                    tokens,
                    notification: {
                        title: 'New Mention for you',
                        body: `${user._id} mentions you in comment of post ${post._id}`
                    }
                });
            }));
        }
        return reply.toJSON();
    }
    async listComments(user, { postId }, { limit, page }) {
        await this.postService.getPost(postId, user);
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
        });
    }
    async updateComment(user, { postId, commentId }, { content, mentions = [], removeAttachments = [], removeMentions = [] }, files = []) {
        if (mentions?.length && ((await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length)) {
            throw new exception_1.NotFoundException(" some mention not found");
        }
        const post = await this.postService.getPost(postId, user);
        const comment = await this.commentRepository.findOne({ filter: { _id: commentId, postId, createdBy: user._id } });
        if (!comment) {
            throw new exception_1.NotFoundException(" Invalid Comment");
        }
        removeAttachments = removeAttachments.filter(ele => comment.attachments.includes(ele));
        const commentAttachmentsLength = comment.attachments.length + files.length - removeAttachments.length;
        if (commentAttachmentsLength > 3) {
            throw new exception_1.BadRequestException('Can not exceed than 3 files');
        }
        const commentContent = content ?? comment.content;
        if (!commentContent.length && commentAttachmentsLength < 1) {
            throw new exception_1.BadRequestException('Comment is empty and it must has content');
        }
        let newAttachments = [];
        if (files.length) {
            newAttachments = await this.cloudService.uploadAssets({ files, path: `Post/${post.folderId}/Comments/${comment.folderId}` });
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
                                        removeMentions.map(ele => (0, utils_1.toObjectId)(ele))
                                    ]
                                },
                                mentions.map(ele => (0, utils_1.toObjectId)(ele))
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
        });
        if (!updateComment) {
            if (newAttachments?.length) {
                await this.cloudService.deleteAssets({ Keys: newAttachments });
            }
            throw new exception_1.NotFoundException('Invalid comment');
        }
        if (removeAttachments?.length) {
            await this.cloudService.deleteAssets({ Keys: removeAttachments });
        }
        return updateComment.toJSON();
    }
    async react({ postId, commentId }, { emoji }, user) {
        await this.postService.getPost(postId, user);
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
                                    }
                                },
                                in: {
                                    $cond: [
                                        { $gt: [{ $size: "$$userReactions" }, 0] },
                                        {
                                            $cond: [
                                                { $eq: [{ $first: "$$userReactions.emoji" }, emoji] },
                                                {
                                                    $filter: {
                                                        input: "$reactions",
                                                        as: "item",
                                                        cond: { $ne: ["$$item.createdBy", user._id] }
                                                    }
                                                },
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
        });
        if (!comment) {
            throw new exception_1.NotFoundException("Invalid comment Id !!!");
        }
        return comment.toJSON();
    }
    async getCommentById({ commentId, postId }, user) {
        const post = await this.postService.getPost(postId, user);
        const comment = await this.commentRepository.findOne({
            filter: {
                _id: commentId,
                postId,
            },
            options: {
                populate: [{ path: "replies", populate: [{ path: "replies" }] }]
            }
        });
        if (!comment) {
            throw new exception_1.NotFoundException(" Ivalid Comment Id");
        }
        return comment.toJSON();
    }
    async hardDeleteComment({ postId, commentId }, user) {
        const post = await this.postService.getPost(postId, user);
        const postOwner = post.createdBy.toString() === user._id.toString();
        const comment = await this.commentRepository.findOneAndDelete({
            filter: {
                _id: commentId,
                postId,
                ...(postOwner ? {} : { createdBy: user._id })
            }
        });
        if (!comment) {
            throw new exception_1.NotFoundException(" Invalid Comment Id");
        }
        const Keys = [...comment.attachments];
        const deleteCommentIds = [comment._id.toString()];
        const replies = await this.commentRepository.find({ filter: { commentId, paranoid: false } });
        for (const reply of replies) {
            Keys.push(...reply.attachments);
            deleteCommentIds.push(reply._id.toString());
        }
        await this.commentRepository.deleteMany({ filter: { commentId } });
        await this.notificationService.deleteCommentNotifications(deleteCommentIds);
        if (Keys.length) {
            await this.cloudService.deleteAssets({ Keys });
        }
        return 'Comment Deleted Successfully';
    }
    async softDeleteComment({ postId, commentId }, user) {
        const post = await this.postService.getPost(postId, user);
        const postOwner = post.createdBy.toString() === user._id.toString();
        const comment = await this.commentRepository.findOneAndUpdate({
            filter: {
                _id: commentId,
                postId,
                ...(postOwner ? {} : { createdBy: user._id })
            },
            update: { deletedAt: new Date() }
        });
        if (!comment) {
            throw new exception_1.NotFoundException("Invalid Comment Id");
        }
        const replies = await this.commentRepository.find({ filter: { commentId } });
        const deletedCommentIds = [comment._id.toString(), ...replies.map(reply => reply._id.toString())];
        await this.commentRepository.updateMany({
            filter: { commentId },
            update: { deletedAt: new Date() }
        });
        await this.notificationRepository.updateMany({
            filter: { target_id: { $in: deletedCommentIds.map(id => (0, utils_1.toObjectId)(id)) } },
            update: { deletedAt: new Date() }
        });
        return 'Comment Deleted Successfully';
    }
}
exports.CommentService = CommentService;
exports.commentService = new CommentService();
