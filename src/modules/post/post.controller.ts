import { NextFunction, Request, Response, Router } from "express";
import { ResponseFormatter, authentication, uploadMiddleware, validation } from "../../middleware";
import postService from "./post.service";
import * as validators from './post.validation.js'
import { IUser, ISuccessResponse, IPaginate, IPost } from "../../common/interface";
import { IFile } from "../../common/types";
import { fileValidation, localFileUpload } from "../../common/utils/multer";
import { listPostDTO, postByIdDTO, postReactionDTO, updatePostDTO } from "./dto";


const router = Router({ caseSensitive: true, strict: true })

router.get("/",
    authentication(),
    validation(validators.listPosts),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<IPost>>> => {
            const data = await postService.list(req.user, req.validate.query as listPostDTO['query'])
            return { message: 'Done', data }
        }
    )
)

router.get("/my-posts",
    authentication(),
    validation(validators.listPosts),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<IPost>>> => {
            const data = await postService.myPosts(req.user, req.validate.query as listPostDTO['query'])
            return { message: 'Done', data }
        }
    )
)

router.get("/:postId",
    authentication(),
    validation(validators.postById),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPost>> => {
            const data = await postService.getPostById(req.validate.params as postByIdDTO['params'], req.user)
            return { message: 'Comment Reaction changed Successfully', data }
        }
    )
)

router.post("/create-post",
    authentication(),
    uploadMiddleware({
        multerMiddelware: localFileUpload({}).array('attachments', 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.postSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPost>> => {
            const data = await postService.createPost(req.validate.body, req.user, req.files as IFile[])
            return { message: 'Post Created Successfully', data }
        }
    )
)

router.patch("/update-post/:postId",
    authentication(),
    uploadMiddleware({
        multerMiddelware: localFileUpload({}).array('attachments', 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.updatePostSchema),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPost>> => {
            const data = await postService.updatePost(req.validate.params as updatePostDTO['params'], req.validate.body as updatePostDTO['body'], req.user, req.files as IFile[])
            return { message: 'Post Updated Successfully', data }
        }
    )
)

router.patch("/change-react/:postId",
    authentication(),
    validation(validators.postRections),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPost>> => {
            const data = await postService.changeReact(req.validate.params as postReactionDTO['params'], req.validate.body as postReactionDTO['body'], req.user)
            return { message: 'Post Reaction changed Successfully', data }
        }
    )
)

router.delete("/remove-react/:postId",
    authentication(),
    validation(validators.postRections),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPost>> => {
            const data = await postService.removeReact(req.validate.params as postReactionDTO['params'], req.validate.body as postReactionDTO['body'], req.user)
            return { message: 'Post Reaction deleted Successfully', data }
        }
    )
)

router.patch("/react/:postId",
    authentication(),
    validation(validators.postRections),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPost>> => {
            const data = await postService.react(req.validate.params as postReactionDTO['params'], req.validate.body as postReactionDTO['body'], req.user)
            return { message: 'Post Reaction changed Successfully', data }
        }
    )
)

router.delete("/hard-delete/:postId",
    authentication(),
    validation(validators.postById),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await postService.hardDeletePost(req.validate.params as postByIdDTO['params'], req.user)
            return { message: 'Post deleted Successfully', data }
        }
    )
)

router.delete("/soft-delete/:postId",
    authentication(),
    validation(validators.postById),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await postService.softDeletePost(req.validate.params as postByIdDTO['params'], req.user)
            return { message: 'Post deleted Successfully', data }
        }
    )
)

export default router