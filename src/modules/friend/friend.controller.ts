import { NextFunction, Request, Response, Router } from "express";
import { authentication, ResponseFormatter, validation } from "../../middleware";
import { IFriendRequest, IPaginate, ISuccessResponse, IUser } from "../../common/interface";
import * as validators from './friend.validation.js'
import friendService from "./friend.service.js";

const router = Router({ strict: true, caseSensitive: true })


router.post('/friend-request',
    authentication(),
    validation(validators.friendRequestSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IFriendRequest>> => {
            const data = await friendService.friendRequest(req.validate.body, req.user)
            return { status: 201, data }
        }
    )
)

router.patch('/accept-friend-request/:friendRequestId',
    authentication(),
    validation(validators.acceptFriendRequestSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IFriendRequest>> => {
            const data = await friendService.acceptFriendRequest(req.validate.params, req.user)
            return { status: 201, data }
        }
    )
)

router.patch('/cancel-friend-request/:friendRequestId',
    authentication(),
    validation(validators.acceptFriendRequestSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IFriendRequest>> => {
            const data = await friendService.cancelFriendRequest(req.validate.params, req.user)
            return { status: 201, data }
        }
    )
)

router.get('/my-friends',
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<IUser>>> => {
            const data = await friendService.getMyFriends(req.user)
            return { status: 200, data }
        }
    )
)

router.patch('/unfriend/:receiverId',
    authentication(),
    validation(validators.unfriendSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await friendService.unfriend(req.validate.params, req.user)
            return { status: 201, data }
        }
    )
)

router.patch('/block-user/:receiverId',
    authentication(),
    validation(validators.unfriendSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await friendService.blockUser(req.validate.params, req.user)
            return { status: 201, data }
        }
    )
)

router.patch('/unblock-user/:receiverId',
    authentication(),
    validation(validators.unfriendSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await friendService.unblockUser(req.validate.params, req.user)
            return { status: 201, data }
        }
    )
)

export default router