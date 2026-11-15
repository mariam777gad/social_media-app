import { NextFunction, Request, Response, Router } from "express";
import { ResponseFormatter, autharization, authentication, validation } from "../../middleware";
import userService from "./user.service.js";
import * as validators from './user.validation.js'
import { IUser, ISuccessResponse } from "../../common/interface";

const router = Router({ caseSensitive: true, strict: true })

router.get("/",
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            const data = await userService.profile(req.user)
            return { res, message: 'User Found ', data }
        }
    )
)

router.patch("/",
    authentication(),
    validation(validators.updateSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IUser>> => {
            const result = await userService.updateUserInfo(req.user, req.validate.body)
            return { message: 'User Data Updated Successfully ', data: result }
        }
    )
)

router.patch("/privacy",
    authentication(),
    validation(validators.privateSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IUser>> => {
            const result = await userService.changeAccountPrivacy(req.user, req.validate.body)
            return { message: 'User Privacy Updated Successfully ', data: result }
        }
    )
)

router.get('/search',
    authentication(),
    validation(validators.searchSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            const data = await userService.getUsers(req.user, req.validate.query)
            return { message: 'Users Fetched Successfully', data }
        }
    )
)

router.patch("/follow/:followingId",
    authentication(),
    validation(validators.followAndUnFollowSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IUser | null>> => {
            const data = await userService.followUser(req.user, req.validate.params)
            return { message: 'User Followed Successfully', data }
        }
    )
)

router.patch("/unfollow/:followingId",
    authentication(),
    validation(validators.followAndUnFollowSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IUser>> => {
            const data = await userService.unfollowUser(req.user, req.validate.params)
            return { message: 'User Unfollowed Successfully', data }
        }
    )
)

router.get('/suggestions',
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            const data = await userService.getSuggestion(req.user)
            return { message: 'Suggestions Fetched Successfully', data }
        }
    )
)
export default router