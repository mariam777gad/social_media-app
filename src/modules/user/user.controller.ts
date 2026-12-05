import { NextFunction, Request, Response, Router } from "express";
import { ResponseFormatter, authentication, uploadMiddleware, validation } from "../../middleware";
import userService from "./user.service.js";
import * as validators from './user.validation.js'
import { IUser, ISuccessResponse, IPaginate } from "../../common/interface";
import { fileValidation, localFileUpload } from "../../common/utils/multer";
import { IFile } from "../../common/types";

const router = Router({ caseSensitive: true, strict: true })

router.get("/",
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IUser>> => {
            const data = await userService.profile(req.user)
            return { message: 'User Found ', data }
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
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<IUser>>> => {
            const data = await userService.getUsers(req.user, req.validate.query)
            return { message: 'Users Fetched Successfully', data }
        }
    )
)

// router.patch("/follow/:followingId",
//     authentication(),
//     validation(validators.followAndUnFollowSchema),
//     ResponseFormatter(
//         async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse> => {
//             await userService.followUser(req.user, req.validate.params)
//             return { message: 'User Followed Successfully' }
//         }
//     )
// )

// router.patch("/unfollow/:followingId",
//     authentication(),
//     validation(validators.followAndUnFollowSchema),
//     ResponseFormatter(
//         async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse> => {
//             await userService.unfollowUser(req.user, req.validate.params)
//             return { message: 'User Unfollowed Successfully' }
//         }
//     )
// )

router.get('/suggestions',
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<IUser>>> => {
            const data = await userService.getSuggestion(req.user)
            return { message: 'Suggestions Fetched Successfully', data }
        }
    )
)

router.patch("/profile-image",
    authentication(),
    uploadMiddleware({
        isRequired: true,
        multerMiddelware: localFileUpload({}).single('attachment'),
        customPath: "User",
        validation: fileValidation.image
    })
    , ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IUser>> => {
            const account = await userService.profileImage(req.file as IFile, req.user)
            return { message: 'User Image Added Successfully ', data: account }
        }
    )
)

router.patch("/profile-cover-image",
    authentication(),
    uploadMiddleware({
        isRequired: true,
        multerMiddelware: localFileUpload({}).array('attachments', 3),
        customPath: "UserCover",
        validation: fileValidation.image
    })
    , ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IUser>> => {
            const account = await userService.profileCoverImages(req.files as IFile[], req.user)
            return { message: 'User Image Cover Added Successfully ', data: account }
        }
    )
)

router.patch("/delete-user-folder",
    authentication()
    , ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IUser>> => {
            const account = await userService.deleteUserFolder(req.user)
            return { message: 'User Folder Deleted Successfully ', data: account }
        }
    )
)

router.patch("/presigned-url",
    authentication(),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const url = await userService.preSignedURL(req.body, req.user)
            return { message: 'Get PreSigned URL Successfully ', data: url }
        }
    )
)

export default router