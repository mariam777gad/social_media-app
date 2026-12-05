import { NextFunction, Request, RequestHandler, Response } from "express"
import { BadRequestException } from "../common/exception"
import { processMulterUpload } from "../common/utils/multer"

export const uploadMiddleware = ({ isRequired = true, multerMiddelware, customPath = 'general', validation = [] }: { isRequired?: boolean, multerMiddelware: RequestHandler, customPath?: string, validation: string[] }) => {

    return (req: Request, res: Response, next: NextFunction) => {
        multerMiddelware(req, res, async (error: any) => {
            if (error) {
                next(new Error(error.message, { cause: { status: 400 } }))
                return
            }

            try {
                if (isRequired &&
                    (!req.file) &&
                    !(Array.isArray(req.files) && req.files.length) &&
                    !(typeof req.files == 'object' && Object.keys(req.files).length)) {
                    next(new BadRequestException('File is required'))
                    return;
                }

                await processMulterUpload({ customPath, validation, req })
                next()
            } catch (error: any) {
                next(new Error(error.message, { cause: { status: 400 } }))
            }
        })
    }
}
