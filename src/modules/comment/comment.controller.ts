import { NextFunction, Request, Response, Router } from "express";
import { authentication, ResponseFormatter, uploadMiddleware, validation } from "../../middleware";
import * as validators from './comment.validation'
import { IComment, IPaginate, ISuccessResponse } from "../../common/interface";
import { commentService } from "./comment.service.js";
import { IFile } from "../../common/types";
import { commentByIdDTO, createCommentDTO, listCommentDTO, reactionCommentDTO, replyCommentDTO, updateCommentDTO } from "./dto";
import { fileValidation, localFileUpload } from "../../common/utils/multer";


const router = Router({ caseSensitive: true, strict: true })


router.post("/create-comment/:postId",
    authentication(),
    uploadMiddleware({
        multerMiddelware: localFileUpload({}).array('attachments', 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.createComment),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IComment>> => {
            const data = await commentService.createComment(req.user, req.validate.params as createCommentDTO['params'], req.validate.body as createCommentDTO['body'], req.files as IFile[])
            return { message: 'Done', data }
        }
    )
)

router.post("/reply-comment/:postId/:commentId",
    authentication(),
    uploadMiddleware({
        multerMiddelware: localFileUpload({}).array('attachments', 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.replyComment),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IComment>> => {
            const data = await commentService.replyComment(req.user, req.validate.params as replyCommentDTO['params'], req.validate.body as replyCommentDTO['body'], req.files as IFile[])
            return { message: 'Done', data }
        }
    )
)

router.get("/:postId",
    authentication(),
    validation(validators.listComments),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IPaginate<IComment>>> => {
            const data = await commentService.listComments(req.user, req.validate.params as listCommentDTO['params'], req.validate.query as listCommentDTO['query'])
            return { message: 'Done', data }
        }
    )
)

router.patch("/update-comment/:postId/:commentId",
    authentication(),
    uploadMiddleware({
        multerMiddelware: localFileUpload({}).array('attachments', 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.updateComment),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<any>> => {
            const data = await commentService.updateComment(req.user, req.validate.params as updateCommentDTO['params'], req.validate.body as updateCommentDTO['body'], req.files as IFile[])
            return { message: 'Comment Updated Successfully', data }
        }
    )
)

router.patch("/react/:postId/:commentId",
    authentication(),
    validation(validators.commentRections),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IComment>> => {
            const data = await commentService.react(req.validate.params as reactionCommentDTO['params'], req.validate.body as reactionCommentDTO['body'], req.user)
            return { message: 'Comment Reaction changed Successfully', data }
        }
    )
)

router.get("/:postId/:commentId",
    authentication(),
    validation(validators.commentById),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<IComment>> => {
            const data = await commentService.getCommentById(req.validate.params as commentByIdDTO['params'], req.user)
            return { message: 'Comment Reaction changed Successfully', data }
        }
    )
)

router.delete("/hard-delete/:postId/:commentId",
    authentication(),
    validation(validators.commentById),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await commentService.hardDeleteComment(req.validate.params as commentByIdDTO['params'], req.user)
            return { message: 'Comment Deleted Successfully', data }
        }
    )
)

router.delete("/soft-delete/:postId/:commentId",
    authentication(),
    validation(validators.commentById),
    ResponseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<ISuccessResponse<string>> => {
            const data = await commentService.softDeleteComment(req.validate.params as commentByIdDTO['params'], req.user)
            return { message: 'Comment Deleted Successfully', data }
        }
    )
)

export default router