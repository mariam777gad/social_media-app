import { NextFunction, Request, RequestHandler, Response } from "express"
import { ISuccessResponse } from "../common/interface"


export const ResponseFormatter = (handler: Function):RequestHandler => {
    return async (
        req: Request,
        res: Response,
        next: NextFunction): Promise<Response | void> => {

        const {
            status = 200,
            message = "true",
            data = undefined,
            extra = undefined
        }: ISuccessResponse = await handler(req, res, next) || {}

        if (res.headersSent) { return; }

        res.status(status).json({ status, message, data, extra })
    }
}