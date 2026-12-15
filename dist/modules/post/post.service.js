"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostService = void 0;
const exception_1 = require("../../common/exception");
const repository_1 = require("../../common/repository");
const service_1 = require("../../common/service");
const email_1 = require("../../common/utils/email");
const objectId_1 = require("./../../common/utils/objectId");
const enum_1 = require("../../common/enum");
class PostService {
    userRepository;
    followRepository;
    postRepository;
    commentRepository;
    casheService;
    tokenService;
    cloudService;
    notificationFCMService;
    notificationRepository;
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
    }
    getPrivcy(user) {
        return {
            $or: [
                { privacy: enum_1.PrivacyEnum.PUBLIC },
                { privacy: enum_1.PrivacyEnum.PRIVATE, createdBy: user._id },
                { privacy: enum_1.PrivacyEnum.FRIENDS, createdBy: { $in: [user._id, ...(user.friends ?? [])] } }
            ]
        };
    }
    async getPost(postId, user) {
        const post = await this.postRepository.findOne({
            filter: {
                _id: (0, objectId_1.toObjectId)(postId),
                ...this.getPrivcy(user)
            },
            options: {
                populate: [{
                        path: "comments",
                        match: { commentId: { $exists: false } },
                        populate: [{ path: "replies", populate: [{ path: "replies" }] }]
                    }]
            }
        });
        if (!post) {
            throw new exception_1.NotFoundException(' Invalid Post');
        }
        return post;
    }
    async getPostById({ postId }, user) {
        const post = await this.postRepository.findOne({
            filter: { _id: postId, ...this.getPrivcy(user) },
            options: {
                populate: [{
                        path: "comments",
                        match: { commentId: { $exists: false } },
                        populate: [{ path: "replies", populate: [{ path: "replies" }] }]
                    }]
            }
        });
        if (!post) {
            throw new exception_1.NotFoundException(' Invalid Post Id');
        }
        return post.toJSON();
    }
    async list(user, { page, limit, search }) {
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
        });
    }
    async myPosts(user, { page, limit }) {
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
        });
    }
    async createPost({ allowShare, privacy, content, mentions }, user, files) {
        const folderId = (0, email_1.createOtp)();
        let attachments = [];
        if (mentions?.length && ((await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length)) {
            throw new exception_1.NotFoundException(" some mention not found");
        }
        if (files?.length) {
            attachments = await this.cloudService.uploadAssets({ files, path: `Post/${folderId}` });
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
        });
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
                        body: `${user._id} mentions you `
                    }
                });
            }));
        }
        return post.toJSON();
    }
    async updatePost({ postId }, { allowShare, content, mentions = [], privacy, removeAttachments = [], removeMentions = [] }, user, files = []) {
        if (mentions?.length && ((await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions?.length)) {
            throw new exception_1.NotFoundException(" some mention not found");
        }
        const post = await this.postRepository.findOne({ filter: { _id: postId, createdBy: user._id } });
        if (!post) {
            throw new exception_1.NotFoundException(' Invalid Post Id');
        }
        removeAttachments = removeAttachments.filter(ele => post.attachments.includes(ele));
        const postAttachmentsLength = post.attachments.length + files.length - removeAttachments.length;
        if (postAttachmentsLength > 3) {
            throw new exception_1.BadRequestException('Can not exceed than 3 files');
        }
        const postContent = content ?? post.content;
        if (!postContent.length && postAttachmentsLength < 1) {
            throw new exception_1.BadRequestException('Post is empty and it must has content');
        }
        let newAttachments = [];
        if (files.length) {
            newAttachments = await this.cloudService.uploadAssets({ files, path: `Post/${post.folderId}` });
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
                                        removeMentions.map(ele => (0, objectId_1.toObjectId)(ele))
                                    ]
                                },
                                mentions.map(ele => (0, objectId_1.toObjectId)(ele))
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
        if (!updatedpost) {
            if (newAttachments?.length) {
                await this.cloudService.deleteAssets({ Keys: newAttachments });
            }
            throw new exception_1.NotFoundException('Invalid post');
        }
        if (removeAttachments?.length) {
            await this.cloudService.deleteAssets({ Keys: removeAttachments });
        }
        return updatedpost.toJSON();
    }
    async removeReact({ postId }, { emoji }, user) {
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
        });
        if (!post) {
            throw new exception_1.NotFoundException("Invalid Post");
        }
        return post.toJSON();
    }
    async changeReact({ postId }, { emoji }, user) {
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
        });
        if (!post) {
            throw new exception_1.NotFoundException("Invalid Post");
        }
        return post.toJSON();
    }
    async react({ postId }, { emoji }, user) {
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
        if (!post) {
            throw new exception_1.NotFoundException("Invalid Post Id !!!!!!!!!");
        }
        return post.toJSON();
    }
    async hardDeletePost({ postId }, user) {
        const post = await this.postRepository.findOneAndDelete({
            filter: { _id: postId, createdBy: user._id }
        });
        if (!post) {
            throw new exception_1.NotFoundException("Invalid Post Id");
        }
        const comments = await this.commentRepository.find({ filter: { postId, paranoid: false } });
        const commentIds = comments.map(comment => comment._id);
        await Promise.allSettled([
            this.commentRepository.deleteMany({ filter: { postId } }),
            this.notificationRepository.deleteMany({ filter: { target_id: { $in: commentIds } } }),
            this.cloudService.deleteFolderByPrefix({ Prefix: `Post/${post.folderId}/` })
        ]);
        return 'Post Deleted Successfully';
    }
    async softDeletePost({ postId }, user) {
        const post = await this.postRepository.findOneAndUpdate({
            filter: { _id: postId, createdBy: user._id },
            update: { deletedAt: new Date() }
        });
        if (!post) {
            throw new exception_1.NotFoundException("Invalid Post Id");
        }
        const comments = await this.commentRepository.find({ filter: { postId } });
        const commentIds = comments.map(comment => comment._id);
        await Promise.allSettled([
            this.commentRepository.updateMany({
                filter: { postId },
                update: { deletedAt: new Date() }
            }),
            this.notificationRepository.updateMany({
                filter: { target_id: { $in: commentIds } },
                update: { deletedAt: new Date() }
            })
        ]);
        return 'Post Deleted Successfully';
    }
}
exports.PostService = PostService;
exports.default = new PostService();
