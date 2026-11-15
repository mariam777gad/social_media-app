
import * as zod from 'zod'
import { confirmEmail, login, reSendConfirmEmail, signUpSchema } from '../authentiction.validation'

export type SignUpDTO = zod.infer<ReturnType<typeof signUpSchema>>
export type ConfirmEmailDTO = zod.infer<ReturnType<typeof confirmEmail>>['body']
export type ReSendConfirmEmailDTO = zod.infer<ReturnType<typeof reSendConfirmEmail>>['body']
export type LoginDTO = zod.infer<ReturnType<typeof login>>['body']