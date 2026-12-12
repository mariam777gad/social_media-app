
import * as zod from 'zod'
import { acceptFriendRequestSchema, friendRequestSchema, unfriendSchema } from '../friend.validation.js'

export type friendRequestDTO = zod.infer<ReturnType<typeof friendRequestSchema>>['body']
export type acceptFriendRequestDTO = zod.infer<ReturnType<typeof acceptFriendRequestSchema>>['params']
export type unfriendDTO = zod.infer<ReturnType<typeof unfriendSchema>>['params']
