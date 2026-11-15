"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.autharization = exports.authentication = exports.BeareAuth = void 0;
const enum_1 = require("../common/enum");
const service_1 = require("../common/service");
const exception_1 = require("../common/exception");
const BeareAuth = async ({ req, tokenType = enum_1.TokenTypeEnum.ACCESS }) => {
    const [key, credential] = (req.headers["authorization"]?.split(' ') || []);
    const { user, payload } = await service_1.tokenService.decodeToken({ authorization: credential, tokenType });
    req.user = user;
    req.payload = payload;
};
exports.BeareAuth = BeareAuth;
const authentication = (tokenType = enum_1.TokenTypeEnum.ACCESS) => {
    return async (req, res, next) => {
        try {
            const { authorization } = req.headers;
            if (!authorization)
                throw new exception_1.UnauthorizedException('Unauthorized account');
            const [key, credential] = (authorization?.split(' ') || []);
            switch (key) {
                case "Bearer":
                    await (0, exports.BeareAuth)({ req, tokenType });
                    break;
                case "Basic":
                    const [email, password] = Buffer.from(credential, 'base64').toString().split(':');
                    req.user = await service_1.tokenService.BasicAuth({ email, password });
                    break;
                default:
                    return next(new exception_1.BadRequestException("Invalid authentication schema"));
            }
            next();
        }
        catch (error) {
            next(error);
        }
    };
};
exports.authentication = authentication;
const autharization = (accessRole) => {
    return async (req, res, next) => {
        if ((req.user.role ?? enum_1.RoleEnum.USER) < accessRole)
            throw new exception_1.ForbiddenException('Forbidden Account Only Admin');
        next();
    };
};
exports.autharization = autharization;
