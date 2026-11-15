"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.tokenService = exports.TokenService = void 0;
const node_crypto_1 = require("node:crypto");
const config_js_1 = require("../../config.js");
const enum_1 = require("../enum");
const exception_1 = require("../exception");
const repository_1 = require("../repository");
const cache_sevice_js_1 = require("./cache.sevice.js");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const security_1 = require("../security");
const utils_1 = require("../utils");
class TokenService {
    cachService;
    userRepository;
    constructor() {
        this.cachService = cache_sevice_js_1.cacheService;
        this.userRepository = new repository_1.UserRepository();
    }
    userBaseRevokedTokenId({ userId }) {
        return `User::${userId.toString()}::Revoke_Token`;
    }
    userRevokedTokenId({ userId, jti }) {
        return `${this.userBaseRevokedTokenId({ userId })}::${jti}`;
    }
    async generateToken({ payload = {}, secret = config_js_1.ACCESS_USER_TOKEN_SEGNATURE, options = {} }) {
        const token = jsonwebtoken_1.default.sign(payload, secret, options);
        return token;
    }
    async verifyToken({ token = "", secret = config_js_1.ACCESS_USER_TOKEN_SEGNATURE }) {
        const payload = jsonwebtoken_1.default.verify(token, secret);
        return payload;
    }
    async getSignature({ tokenType = enum_1.TokenTypeEnum.ACCESS, role = enum_1.RoleEnum.USER }) {
        const signature = await this.getTokenSignature({ role });
        return tokenType === enum_1.TokenTypeEnum.ACCESS ? signature.accessSignature : signature.refreshSignature;
    }
    async getTokenSignature({ role = enum_1.RoleEnum.USER }) {
        let signature;
        switch (role) {
            case enum_1.RoleEnum.ADMIN:
                signature = { accessSignature: config_js_1.ACCESS_ADMIN_TOKEN_SEGNATURE, refreshSignature: config_js_1.REFRESH_ADMIN_TOKEN_SEGNATURE };
                break;
            default:
                signature = { accessSignature: config_js_1.ACCESS_USER_TOKEN_SEGNATURE, refreshSignature: config_js_1.REFRESH_USER_TOKEN_SEGNATURE };
                break;
        }
        return signature;
    }
    async decodeToken({ authorization = '', tokenType = enum_1.TokenTypeEnum.ACCESS }) {
        const decode = jsonwebtoken_1.default.decode(authorization);
        if (!decode?.aud?.length)
            throw new exception_1.BadRequestException('Invalid token payload');
        const payload = await this.verifyToken({
            token: authorization,
            secret: await this.getSignature({ tokenType, role: decode?.aud[0] })
        });
        if (!payload?.sub)
            throw new exception_1.BadRequestException('Invalid token payload');
        if (await this.cachService.Exist({ key: this.userRevokedTokenId({ userId: (0, utils_1.toObjectId)(payload.sub), jti: payload.jti }) })) {
            throw new exception_1.UnauthorizedException('Token has been revoked');
        }
        const user = await this.userRepository.findById({
            id: (0, utils_1.toObjectId)(payload.sub),
        });
        if (!user)
            throw new exception_1.NotFoundException('Invalid token payload');
        if ((user.changeCredentialTime?.getTime() ?? 0) > payload.iat * 1000) {
            throw new exception_1.UnauthorizedException('Token has been revoked');
        }
        return { user, payload };
    }
    async createTokenCredentials({ user, issuer, options }) {
        const { accessSignature, refreshSignature } = await this.getTokenSignature({ role: user.role });
        const jwtid = (0, node_crypto_1.randomUUID)();
        const accessToken = await this.generateToken({
            payload: { sub: user._id },
            secret: accessSignature,
            options: {
                ...options,
                audience: [user.role],
                issuer,
                expiresIn: config_js_1.ACCESS_TOKEN_EXPIRES_IN,
                jwtid
            }
        });
        const refreshToken = await this.generateToken({
            payload: { sub: user._id },
            secret: refreshSignature,
            options: {
                ...options,
                audience: [user.role],
                issuer,
                expiresIn: config_js_1.REFRESH_TOKEN_EXPIRES_IN,
                jwtid
            },
        });
        return { accessToken, refreshToken };
    }
    async createRevokedToken({ payload }) {
        const consumedTime = Math.ceil(Date.now() / 1000) - payload.iat;
        const refreshTokenExpireIn = payload.iat + config_js_1.REFRESH_TOKEN_EXPIRES_IN;
        const ttl = refreshTokenExpireIn - consumedTime;
        await this.cachService.Set({ key: this.userRevokedTokenId({ userId: (0, utils_1.toObjectId)(payload.sub), jti: payload.jti }), value: payload.jti, ttl });
        return;
    }
    async BasicAuth({ email, password }) {
        const account = await this.userRepository.findOne({
            filter: { email },
            options: {},
        });
        if (!account)
            throw new exception_1.NotFoundException('Invalid Email Or Password');
        const match = await (0, security_1.compare)(password, account.password);
        if (!match)
            throw new exception_1.NotFoundException('Invalid Email Or Password');
        account.phone = await (0, security_1.decryption)(account.phone);
        return account;
    }
}
exports.TokenService = TokenService;
exports.tokenService = new TokenService();
