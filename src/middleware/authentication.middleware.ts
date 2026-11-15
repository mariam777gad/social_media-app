import { RoleEnum, TokenTypeEnum } from "../common/enum"
import { NextFunction, Request, Response } from "express"
import { tokenService } from "../common/service"
import { BadRequestException, ForbiddenException, UnauthorizedException } from "../common/exception"


export const BeareAuth = async ({ req, tokenType = TokenTypeEnum.ACCESS }: { req: Request, tokenType: TokenTypeEnum }) => {
    const [key, credential] = (req.headers["authorization"]?.split(' ') || []) as [string, string]
    const { user, payload } = await tokenService.decodeToken({ authorization: credential as string, tokenType })
    req.user = user
    req.payload = payload
}

export const authentication = (tokenType = TokenTypeEnum.ACCESS) => {
    return async (req: Request, res: Response, next: NextFunction) => {

        try {
            const { authorization } = req.headers
            if (!authorization) throw new UnauthorizedException('Unauthorized account')

            //Bearer & Basic  token validation 
            const [key, credential] = (authorization?.split(' ') || []) as [string, string]

            switch (key) {
                case "Bearer":
                    await BeareAuth({ req, tokenType })
                    break;
                case "Basic":
                    const [email, password] = Buffer.from(credential as string, 'base64').toString().split(':') as [string, string]
                    req.user = await tokenService.BasicAuth({ email, password })
                    break;
                default:
                    return next(new BadRequestException("Invalid authentication schema"))
            }
            next()
        } catch (error) {
            next(error)
        }
    }
}

export const autharization = (accessRole: RoleEnum) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        if ((req.user.role ?? RoleEnum.USER) < accessRole) throw new ForbiddenException('Forbidden Account Only Admin')
        next()
    }
}
