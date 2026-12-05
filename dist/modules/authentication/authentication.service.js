"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthenticationService = void 0;
const repository_1 = require("../../common/repository");
const security_1 = require("../../common/security");
const enum_1 = require("../../common/enum");
const exception_1 = require("../../common/exception");
const email_1 = require("../../common/utils/email");
const service_1 = require("./../../common/service");
const config_js_1 = require("../../config.js");
const google_auth_library_1 = require("google-auth-library");
const utils_1 = require("../../common/utils");
class AuthenticationService {
    userRepository;
    cacheService;
    tokenService;
    client;
    notificationFCMService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.cacheService = service_1.cacheService;
        this.tokenService = service_1.tokenService;
        this.client = new google_auth_library_1.OAuth2Client();
        this.notificationFCMService = service_1.notificationFCMService;
    }
    async verifyGoogleAccount(idToken) {
        const ticket = await this.client.verifyIdToken({
            idToken,
            audience: config_js_1.WEB_CLIENT_IDS,
        });
        const payload = ticket.getPayload();
        if (!payload?.email_verified)
            throw new exception_1.BadRequestException('Email Not Verified');
        return payload;
    }
    async signUpWithGmail({ idToken }, issuer) {
        try {
            const { name, email, picture } = await this.verifyGoogleAccount(idToken);
            const existingAccount = await this.userRepository.findOne({
                filter: { email: email }
            });
            if (existingAccount) {
                if (existingAccount.provider != enum_1.ProviderEnum.GOOGLE) {
                    throw new exception_1.ConflictException('Invalid Account Provider');
                }
                return { status: 200, tokens: await this.tokenService.createTokenCredentials({ user: existingAccount, issuer }) };
            }
            const user = await this.userRepository.createOne({
                data: {
                    userName: name,
                    email,
                    confirmEmail: new Date(),
                    provider: enum_1.ProviderEnum.GOOGLE,
                    image: picture
                }
            });
            return { status: 201, tokens: await this.tokenService.createTokenCredentials({ user, issuer }) };
        }
        catch (error) {
            console.error("LOGIN WITH GMAIL ERROR:", error);
            throw error;
        }
    }
    async sendEmailOtp({ customKey, email, subject, expiresIn = 120, maxTrials = 3, blockInSeconds = 300, title }) {
        const key = customKey ?? (0, email_1.UserEmailKey)({ email, subject });
        const existOtpTTL = await this.cacheService.Ttl({ key });
        if (existOtpTTL > 0)
            throw new exception_1.ConflictException(`Please wait for ${existOtpTTL} seconds before requesting a new OTP.`);
        const oldTrials = await this.cacheService.Get({ key: (0, email_1.UserEmailTrialsKey)({ email, subject }) }) ?? 0;
        if (oldTrials >= maxTrials) {
            throw new exception_1.TooManyRequestsException(`You have exceeded the maximum number of OTP requests. Please try again later.`);
        }
        const code = (0, email_1.createOtp)();
        await this.cacheService.Set({
            key,
            value: await (0, security_1.hash)(code.toString()),
            ttl: expiresIn
        });
        const currentTrials = await this.cacheService.IncrBy({ key: (0, email_1.UserEmailTrialsKey)({ email, subject }) });
        if (currentTrials === 3) {
            await this.cacheService.Expire({ key: (0, email_1.UserEmailTrialsKey)({ email, subject }), ttl: blockInSeconds });
        }
        email_1.emailEvent.emit('sendEmail', {
            recipients: { to: email },
            subject,
            data: { code, title: title ?? subject }
        });
    }
    async signup({ email, password, userName, phone, DOB, gender }) {
        const duplicateAccount = await this.userRepository.findOne({
            filter: { email },
            options: {}
        });
        if (duplicateAccount)
            throw new exception_1.ConflictException('Email Already Exist');
        const account = await this.userRepository.createOne({
            data: {
                userName,
                email,
                password,
                phone,
                DOB,
                gender
            }
        });
        await this.sendEmailOtp({ email, subject: enum_1.EmailSubjectEnum.CONFIRM_EMAIL });
        return account.toJSON();
    }
    async confirmEmail({ email, otp }) {
        const account = await this.userRepository.findOne({
            filter: { email, provider: enum_1.ProviderEnum.SYSTEM, confirmEmail: { $exists: false } },
            options: {}
        });
        if (!account)
            throw new exception_1.NotFoundException('Invalid account');
        const hashOtp = await this.cacheService.Get({ key: (0, email_1.UserEmailKey)({ email, subject: enum_1.EmailSubjectEnum.CONFIRM_EMAIL }) });
        if (!hashOtp || !await (0, security_1.compare)(otp, hashOtp))
            throw new exception_1.BadRequestException('Invalid OTP');
        account.confirmEmail = new Date();
        await account.save();
        await this.cacheService.Del({ key: await this.cacheService.Keys({ prefix: (0, email_1.UserEmailKey)({ email, subject: enum_1.EmailSubjectEnum.CONFIRM_EMAIL }) }) });
    }
    async reSendConfirmEmail({ email }) {
        const account = await this.userRepository.findOne({
            filter: { email, provider: enum_1.ProviderEnum.SYSTEM, confirmEmail: { $exists: false } },
            options: {}
        });
        if (!account)
            throw new exception_1.NotFoundException('Invalid account');
        await this.sendEmailOtp({ email, subject: enum_1.EmailSubjectEnum.CONFIRM_EMAIL });
        return;
    }
    async requestForgetPassword({ email }) {
        const account = await this.userRepository.findOne({
            filter: { email, provider: enum_1.ProviderEnum.SYSTEM, confirmEmail: { $exists: true } },
            options: {}
        });
        if (!account)
            throw new exception_1.NotFoundException('Invalid account');
        await this.sendEmailOtp({ email, subject: enum_1.EmailSubjectEnum.FORGET_PASSWORD });
        return;
    }
    async verifyForgetPassword({ email, otp }) {
        const account = await this.userRepository.findOne({
            filter: { email, provider: enum_1.ProviderEnum.SYSTEM, confirmEmail: { $exists: true } },
            options: {}
        });
        if (!account)
            throw new exception_1.NotFoundException('Invalid account');
        const hashOtp = await this.cacheService.Get({ key: (0, email_1.UserEmailKey)({ email, subject: enum_1.EmailSubjectEnum.FORGET_PASSWORD }) });
        if (!hashOtp || !await (0, security_1.compare)(otp, hashOtp))
            throw new exception_1.BadRequestException('Invalid OTP');
        return account;
    }
    async reSetForgetPassword({ email, otp, password }) {
        const account = await this.verifyForgetPassword({ email, otp });
        account.password = password;
        account.changeCredentialTime = new Date();
        await account.save();
        const [otpKeys, revokedKeys] = await Promise.all([
            this.cacheService.Keys({
                prefix: (0, email_1.UserEmailKey)({ email, subject: enum_1.EmailSubjectEnum.FORGET_PASSWORD }),
            }),
            this.cacheService.Keys({
                prefix: this.tokenService.userBaseRevokedTokenId({ userId: account._id }),
            }),
        ]);
        const keysToDelete = [...(otpKeys ?? []), ...(revokedKeys ?? [])];
        if (keysToDelete.length > 0) {
            await this.cacheService.Del({ key: keysToDelete });
        }
        await this.notificationFCMService.removeFCMUser({ userId: account._id });
        return;
    }
    async login({ email, password, FCM }, issuer) {
        const account = await this.userRepository.findOne({
            filter: {
                email,
                provider: enum_1.ProviderEnum.SYSTEM,
                confirmEmail: { $exists: true }
            },
            options: {},
        });
        if (!account)
            throw new exception_1.NotFoundException('Invalid Email Or Password');
        const match = await (0, security_1.compare)(password, account.password);
        if (!match)
            throw new exception_1.NotFoundException('Invalid Email Or Password');
        account.phone = await (0, security_1.decryption)(account.phone);
        await this.notificationFCMService.sendNotifications({
            tokens: await this.notificationFCMService.getFCMs({ userId: account._id }),
            notification: {
                title: 'Login ',
                body: " new login"
            }
        });
        if (FCM) {
            await this.notificationFCMService.sAdd({ userId: account._id, FCM });
        }
        return await this.tokenService.createTokenCredentials({ user: account, issuer });
    }
    async routateToken(payload, user, issuer, { FCM }) {
        const AccessExpiresIn = (payload.iat + config_js_1.ACCESS_TOKEN_EXPIRES_IN) * 1000;
        const CurrentTime = Date.now() + (30 * 60000);
        if (CurrentTime < AccessExpiresIn)
            throw new exception_1.ConflictException('WE can not create new access credential while the current access token is still in valid duration');
        const data = await this.tokenService.createTokenCredentials({ user, issuer });
        await this.tokenService.createRevokedToken({ payload });
        if (FCM) {
            await this.notificationFCMService.sRem({ userId: user._id, FCM });
        }
        return data;
    }
    async logOut(payload, user, { action = enum_1.LogOutEnum.DEVICE, FCM }) {
        switch (action) {
            case enum_1.LogOutEnum.ALL:
                user.changeCredentialTime = new Date();
                await user.save();
                await this.cacheService.Del({ key: await this.cacheService.Keys({ prefix: this.tokenService.userBaseRevokedTokenId({ userId: (0, utils_1.toObjectId)(payload.sub) }) }) });
                await this.notificationFCMService.removeFCMUser({ userId: (0, utils_1.toObjectId)(payload.sub) });
                break;
            default:
                await this.tokenService.createRevokedToken({ payload });
                if (FCM) {
                    await this.notificationFCMService.sRem({ userId: (0, utils_1.toObjectId)(payload.sub), FCM: FCM });
                }
                break;
        }
        return;
    }
}
exports.AuthenticationService = AuthenticationService;
exports.default = new AuthenticationService();
