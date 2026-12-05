import * as zod from 'zod'
import { followAndUnFollowSchema } from '../follow.validation.js'

export type FollowDTO = zod.infer<ReturnType<typeof followAndUnFollowSchema>>['params']
