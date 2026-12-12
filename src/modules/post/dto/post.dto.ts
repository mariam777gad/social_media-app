import * as zod from 'zod'
import { listPosts, postById, postRections, postSchema, updatePostSchema } from '../post.validation'

export type createPostDTO = zod.infer<ReturnType<typeof postSchema>>
export type updatePostDTO = zod.infer<ReturnType<typeof updatePostSchema>>
export type listPostDTO = zod.infer<ReturnType<typeof listPosts>>
export type postReactionDTO = zod.infer<ReturnType<typeof postRections>>
export type postByIdDTO = zod.infer<ReturnType<typeof postById>>

