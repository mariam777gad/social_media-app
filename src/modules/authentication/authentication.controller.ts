import { NextFunction, Request, Response, Router } from "express";
import authservice from "./authentication.service";
import { authentication, ResponseFormatter, validation } from "../../middleware";
import { ISuccessResponse, IUser } from "../../common/interface";
import * as validators from './authentiction.validation'
import { getIssure } from "../../common/utils";
import { ILoginResponse } from "./entities";
import { TokenTypeEnum } from "../../common/enum";

const router = Router({ strict: true, caseSensitive: true })

router.post('/loginWithGmail',
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<ILoginResponse>> => {
            const { tokens, status } = await authservice.signUpWithGmail(req.body, getIssure(req))
            console.log(tokens);
            return { status, data: tokens }
        }
    )
)

router.post('/signup',
    validation(validators.signUpSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IUser>> => {
            const data = await authservice.signup(req.validate.body)
            console.log(data);
            return { status: 201, data }
        }
    )
)

router.patch("/confirm_email", validation(validators.confirmEmail),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse> => {
            await authservice.confirmEmail(req.validate.body)
            return { message: 'Confirm Email Successfully' }
        }
    )
)

router.patch("/resend-confirm_email", validation(validators.reSendConfirmEmail),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse> => {
            await authservice.reSendConfirmEmail(req.validate.body)
            return { message: 'Resend Confirm Email Successfully' }
        }
    )
)

router.post("/request-forget-password", validation(validators.reSendConfirmEmail),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse> => {
            await authservice.requestForgetPassword(req.validate.body)
            return { message: 'Request Forget Password Successfully' }
        }
    )
)

router.post("/verify-forget-password", validation(validators.confirmEmail),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse> => {
            const data = await authservice.verifyForgetPassword(req.validate.body)
            return { message: 'Forget Password Verified Successfully' }
        }
    )
)

router.patch("/reset-forget-password", validation(validators.reSetForgetPassword),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse> => {
            const data = await authservice.reSetForgetPassword(req.validate.body)
            return { message: 'Reset Forget Password Successfully', data }
        }
    )
)

router.post('/login',
    validation(validators.login),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<ILoginResponse>> => {
            const data = await authservice.login(req.validate.body, getIssure(req))
            console.log(data);
            return { data }
        }
    )
)

router.post("/rotate-token", authentication(TokenTypeEnum.REFRESH),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<ILoginResponse>> => {
            const data = await authservice.routateToken(req.payload, req.user, getIssure(req), req.body)
            return { message: 'User Token Rotated Successfully ', data }
        }
    )
)

router.post("/logout", authentication(), ResponseFormatter(
    async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse> => {
        await authservice.logOut(req.payload, req.user, req.body)
        return { message: 'User Loged Out Successfully ' }
    }
))

export default router