import { NextFunction, Request, Response, Router } from "express";
import { ResponseFormatter, authentication, validation } from "../../middleware";
import * as validators from './follow.validation.js'
import { IPaginate, ISuccessResponse ,IFollow} from "../../common/interface";
import followService from "./follow.service.js";

const router = Router({ caseSensitive: true, strict: true })

router.post("/:followingId",
    authentication(),
    validation(validators.followAndUnFollowSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<{ message: string, follow: IFollow }>> => {
            const data = await followService.followUser(req.user, req.validate.params);
            return { message: 'User followed ', data }
        }
    )
)

router.delete("/:followingId",
    authentication(),
    validation(validators.followAndUnFollowSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await followService.unfollowUser(req.user, req.validate.params);
            return { message: 'User unfollowed ', data }
        }
    )
)

router.patch("/manage-follow-request/:followId",
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await followService.manageFollowRequest(req.user, req.params as { followId: string }, req.body);
            return { message: 'User Follow Request Managed ', data }
        }
    )
)

router.get("/get-my-following",
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<IFollow>>> => {
            const data = await followService.getMyFollowing(req.user);
            return { message: 'User Follow Request Managed ', data }
        }
    )
)

router.get("/get-my-followers",
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<IFollow>>> => {
            const data = await followService.getMyFollowers(req.user);
            return { message: 'User Follow Request Managed ', data }
        }
    )
)

router.get("/get-user-followers/:userId",
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<IFollow>>> => {
            const data = await followService.getUserFollowers(req.user, req.params as { userId: string });
            return { message: 'User Follow Request Managed ', data }
        }
    )
)

router.get("/get-user-following/:userId",
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<IFollow>>> => {
            const data = await followService.getUserFollowing(req.user, req.params as { userId: string });
            return { message: 'User Follow Request Managed ', data }
        }
    )
)

export default router