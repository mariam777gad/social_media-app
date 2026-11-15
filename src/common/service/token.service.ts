import { randomUUID } from "node:crypto"
import { ACCESS_ADMIN_TOKEN_SEGNATURE, ACCESS_TOKEN_EXPIRES_IN, ACCESS_USER_TOKEN_SEGNATURE, REFRESH_ADMIN_TOKEN_SEGNATURE, REFRESH_TOKEN_EXPIRES_IN, REFRESH_USER_TOKEN_SEGNATURE } from "../../config.js"
import { TokenTypeEnum, RoleEnum } from "../enum"
import { BadRequestException, NotFoundException, UnauthorizedException } from "../exception"
import { UserRepository } from "../repository"
import { cacheService, CacheService } from "./cache.sevice.js"
import jwt, { JwtPayload, Secret, SignOptions } from 'jsonwebtoken'
import { compare, decryption } from "../security"
import { UserId } from "../interface"
import { toObjectId } from "../utils"
import { HUser } from "../../DB/model"

export type JwtPayloadType = JwtPayload & {
    sub: string;
    aud: number[];
    jti: string;
    iat: number;

}

export class TokenService {

    private readonly cachService: CacheService
    private readonly userRepository: UserRepository
    constructor() {
        this.cachService = cacheService
        this.userRepository = new UserRepository()
    }

    userBaseRevokedTokenId({ userId }: { userId: UserId }): string {
        return `User::${userId.toString()}::Revoke_Token`
    }

    userRevokedTokenId({ userId, jti }: { userId: UserId, jti: string }): string {
        return `${this.userBaseRevokedTokenId({ userId })}::${jti}`
    }

    async generateToken({
        payload = {},
        secret = ACCESS_USER_TOKEN_SEGNATURE,
        options = {}
    }: {
        payload: string | Buffer | object,
        secret: Secret,
        options?: SignOptions,
    }): Promise<string> {
        const token = jwt.sign(payload, secret, options)
        return token
    }

    async verifyToken({
        token = "",
        secret = ACCESS_USER_TOKEN_SEGNATURE
    }: {
        token: string,
        secret: Secret,
    }): Promise<JwtPayloadType> {
        const payload = jwt.verify(token, secret)
        return payload as JwtPayloadType
    }

    async getSignature({
        tokenType = TokenTypeEnum.ACCESS,
        role = RoleEnum.USER
    }: {
        tokenType: TokenTypeEnum,
        role?: RoleEnum
    }): Promise<string> {
        const signature = await this.getTokenSignature({ role })
        return tokenType === TokenTypeEnum.ACCESS ? signature.accessSignature : signature.refreshSignature
    }

    async getTokenSignature({ role = RoleEnum.USER }: { role: RoleEnum }): Promise<{ accessSignature: string, refreshSignature: string }> {
        let signature: { accessSignature: string, refreshSignature: string }
        switch (role) {
            case RoleEnum.ADMIN:
                signature = { accessSignature: ACCESS_ADMIN_TOKEN_SEGNATURE, refreshSignature: REFRESH_ADMIN_TOKEN_SEGNATURE }
                break;
            default:
                signature = { accessSignature: ACCESS_USER_TOKEN_SEGNATURE, refreshSignature: REFRESH_USER_TOKEN_SEGNATURE }
                break;
        }
        return signature
    }

    async decodeToken({
        authorization = '',
        tokenType = TokenTypeEnum.ACCESS
    }: {
        authorization: string,
        tokenType?: TokenTypeEnum
    }): Promise<{ user: HUser, payload: JwtPayloadType }> {

        const decode = jwt.decode(authorization) as JwtPayloadType
        if (!decode?.aud?.length) throw new BadRequestException('Invalid token payload')

        const payload = await this.verifyToken({
            token: authorization,
            secret: await this.getSignature({ tokenType, role: decode?.aud[0] as unknown as RoleEnum })
        })
        if (!payload?.sub) throw new BadRequestException('Invalid token payload')

        if (await this.cachService.Exist({ key: this.userRevokedTokenId({ userId: toObjectId(payload.sub), jti: payload.jti }) })) {
            throw new UnauthorizedException('Token has been revoked')
        }
        const user = await this.userRepository.findById({
            id: toObjectId(payload.sub),
        })
        if (!user) throw new NotFoundException('Invalid token payload')

        if ((user.changeCredentialTime?.getTime() ?? 0) > payload.iat * 1000) {
            throw new UnauthorizedException('Token has been revoked')
        }

        return { user, payload }
    }

    async createTokenCredentials({
        user,
        issuer,
        options
    }: {
        user: HUser,
        issuer: string,
        options?: SignOptions
    }): Promise<{ accessToken: string, refreshToken: string }> {
        const { accessSignature, refreshSignature } = await this.getTokenSignature({ role: user.role as RoleEnum })

        const jwtid = randomUUID()

        const accessToken = await this.generateToken({
            payload: { sub: user._id },
            secret: accessSignature,
            options: {
                ...options,
                audience: [user.role as unknown as string],
                issuer,
                expiresIn: ACCESS_TOKEN_EXPIRES_IN,
                jwtid
            }
        })

        const refreshToken = await this.generateToken({
            payload: { sub: user._id },
            secret: refreshSignature,
            options: {
                ...options,
                audience: [user.role as unknown as string],
                issuer,
                expiresIn: REFRESH_TOKEN_EXPIRES_IN,
                jwtid
            },

        })

        return { accessToken, refreshToken }
    }

    async createRevokedToken({ payload }: { payload: JwtPayloadType }): Promise<void> {
        const consumedTime = Math.ceil(Date.now() / 1000) - payload.iat
        const refreshTokenExpireIn = payload.iat + REFRESH_TOKEN_EXPIRES_IN
        const ttl = refreshTokenExpireIn - consumedTime
        await this.cachService.Set({ key: this.userRevokedTokenId({ userId: toObjectId(payload.sub), jti: payload.jti }), value: payload.jti, ttl })
        return;
    }

    async BasicAuth({ email, password }: { email: string, password: string }) {
        const account = await this.userRepository.findOne({
            filter: { email },
            options: {},
        })
        if (!account) throw new NotFoundException('Invalid Email Or Password')

        //hash
        const match = await compare(password, account.password)
        if (!match) throw new NotFoundException('Invalid Email Or Password')

        //encryption    
        account.phone = await decryption(account.phone as string)


        return account
    }
}

export const tokenService = new TokenService()