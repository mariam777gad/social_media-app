import * as zod from 'zod'
import { commentById, commentRections, createComment, listComments, replyComment, updateComment } from '../comment.validation.js'

export type createCommentDTO = zod.infer<ReturnType<typeof createComment>>
export type updateCommentDTO = zod.infer<ReturnType<typeof updateComment>>
export type listCommentDTO = zod.infer<ReturnType<typeof listComments>>
export type reactionCommentDTO = zod.infer<ReturnType<typeof commentRections>>
export type replyCommentDTO = zod.infer<ReturnType<typeof replyComment>>
export type commentByIdDTO = zod.infer<ReturnType<typeof commentById>>


