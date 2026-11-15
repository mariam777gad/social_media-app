import type{ NextFunction, Request, Response } from "express"
import { IError } from "../common/interface"

export const globalErrorHandler = (error: IError, req:Request, res:Response, next:NextFunction) => {
    return res.status(error.status ?? 500).json({
        error_message: error.message || "Server Error",
        cause: error.cause,
        error: error,
        stack: error.stack,

    })
}


