import { UserRepository } from "../../common/repository";
import { compare, decryption, hash } from "../../common/security";
import { EmailSubjectEnum, LogOutEnum, ProviderEnum } from "../../common/enum";
import { BadRequestException, ConflictException, NotFoundException, TooManyRequestsException } from "../../common/exception";
import { createOtp, emailEvent, UserEmailKey, UserEmailTrialsKey } from "../../common/utils/email";
import { ConfirmEmailDTO, LoginDTO, ReSendConfirmEmailDTO, SignUpDTO } from "./dto";
import { IUser } from "../../common/interface";
import { HydratedDocument } from "mongoose";
import { CacheService, cacheService, JwtPayloadType, notificationFCMService, NotificationFCMService, TokenService, tokenService } from './../../common/service';
import { ILoginResponse, ISignUpWithGmailResponse } from "./entities";
import { HUser } from "../../DB/model";
import { ACCESS_TOKEN_EXPIRES_IN, WEB_CLIENT_IDS } from "../../config.js";
import { OAuth2Client, TokenPayload } from "google-auth-library";
import { toObjectId } from "../../common/utils";

export class AuthenticationService {

    private userRepository: UserRepository
    private cacheService: CacheService
    private tokenService: TokenService
    private client: OAuth2Client;
    private notificationFCMService: NotificationFCMService

    constructor() {
        this.userRepository = new UserRepository()
        this.cacheService = cacheService
        this.tokenService = tokenService
        this.client = new OAuth2Client()
        this.notificationFCMService = notificationFCMService
    }


    async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
        const ticket = await this.client.verifyIdToken({
            idToken,
            audience: WEB_CLIENT_IDS,
        });
        const payload = ticket.getPayload();
        if (!payload?.email_verified) throw new BadRequestException('Email Not Verified')
        return payload
    }

    async signUpWithGmail({ idToken }: { idToken: string }, issuer: string): Promise<ISignUpWithGmailResponse> {
        try {
            const { name, email, picture } = await this.verifyGoogleAccount(idToken)
            const existingAccount = await this.userRepository.findOne({
                filter: { email: email as string }
            })
            if (existingAccount) {

                if (existingAccount.provider != ProviderEnum.GOOGLE) {
                    throw new ConflictException('Invalid Account Provider')
                }
                return { status: 200, tokens: await this.tokenService.createTokenCredentials({ user: existingAccount, issuer }) }

            }
            const user = await this.userRepository.createOne({
                data: {
                    userName: name,
                    email,
                    confirmEmail: new Date(),
                    provider: ProviderEnum.GOOGLE,
                    image: picture
                }
            })
            return { status: 201, tokens: await this.tokenService.createTokenCredentials({ user, issuer }) }

        } catch (error) {
            console.error("LOGIN WITH GMAIL ERROR:", error);
            throw error;
        }
    }

    async sendEmailOtp({
        customKey,
        email,
        subject,
        expiresIn = 120,
        maxTrials = 3,
        blockInSeconds = 300,
        title }: {
            customKey?: string,
            email: string,
            subject: EmailSubjectEnum,
            expiresIn?: number,
            maxTrials?: number,
            blockInSeconds?: number,
            title?: string
        }): Promise<void> {
        const key = customKey ?? UserEmailKey({ email, subject });

        const existOtpTTL = await this.cacheService.Ttl({ key })
        if (existOtpTTL > 0) throw new ConflictException(`Please wait for ${existOtpTTL} seconds before requesting a new OTP.`)

        const oldTrials = await this.cacheService.Get({ key: UserEmailTrialsKey({ email, subject }) }) ?? 0
        if (oldTrials >= maxTrials) {
            throw new TooManyRequestsException(`You have exceeded the maximum number of OTP requests. Please try again later.`)
        }

        const code = createOtp()
        await this.cacheService.Set({
            key,
            value: await hash(code.toString()),
            ttl: expiresIn
        })

        const currentTrials = await this.cacheService.IncrBy({ key: UserEmailTrialsKey({ email, subject }) })
        if (currentTrials === 3) {
            await this.cacheService.Expire({ key: UserEmailTrialsKey({ email, subject }), ttl: blockInSeconds })
        }

        emailEvent.emit('sendEmail', {
            recipients: { to: email },
            subject,
            data: { code, title: title ?? subject }
        })

    }

    async signup({ email, password, userName, phone, DOB, gender }: SignUpDTO['body']): Promise<IUser> {
        const duplicateAccount = await this.userRepository.findOne({
            filter: { email },
            options: {}
        })
        if (duplicateAccount) throw new ConflictException('Email Already Exist')

        const account = await this.userRepository.createOne({
            data: {
                userName,
                email,
                password,
                phone,
                DOB,
                gender
            }
        })

        await this.sendEmailOtp({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL })

        return account.toJSON()
    }

    async confirmEmail({ email, otp }: ConfirmEmailDTO): Promise<void> {
        const account = await this.userRepository.findOne({
            filter: { email, provider: ProviderEnum.SYSTEM, confirmEmail: { $exists: false } },
            options: {}
        })
        if (!account) throw new NotFoundException('Invalid account')

        const hashOtp = await this.cacheService.Get({ key: UserEmailKey({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL }) })
        if (!hashOtp || !await compare(otp, hashOtp)) throw new BadRequestException('Invalid OTP')

        account.confirmEmail = new Date() as unknown as string
        await account.save()

        await this.cacheService.Del({ key: await this.cacheService.Keys({ prefix: UserEmailKey({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL }) }) })
    }

    async reSendConfirmEmail({ email }: ReSendConfirmEmailDTO): Promise<void> {
        const account = await this.userRepository.findOne({
            filter: { email, provider: ProviderEnum.SYSTEM, confirmEmail: { $exists: false } },
            options: {}
        })
        if (!account) throw new NotFoundException('Invalid account')

        await this.sendEmailOtp({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL })

        return
    }

    async requestForgetPassword({ email }: { email: string }): Promise<void> {
        const account = await this.userRepository.findOne({
            filter: { email, provider: ProviderEnum.SYSTEM, confirmEmail: { $exists: true } },
            options: {}
        })
        if (!account) throw new NotFoundException('Invalid account')

        await this.sendEmailOtp({ email, subject: EmailSubjectEnum.FORGET_PASSWORD })

        return;
    }

    async verifyForgetPassword({ email, otp }: { email: string, otp: string }): Promise<HydratedDocument<IUser>> {
        const account = await this.userRepository.findOne({
            filter: { email, provider: ProviderEnum.SYSTEM, confirmEmail: { $exists: true } },
            options: {}
        })
        if (!account) throw new NotFoundException('Invalid account')

        const hashOtp = await this.cacheService.Get({ key: UserEmailKey({ email, subject: EmailSubjectEnum.FORGET_PASSWORD }) })
        if (!hashOtp || !await compare(otp, hashOtp)) throw new BadRequestException('Invalid OTP')

        return account
    }

    async reSetForgetPassword({ email, otp, password }: { email: string, otp: string, password: string }): Promise<void> {

        const account = await this.verifyForgetPassword({ email, otp })
        account.password = password
        account.changeCredentialTime = new Date()
        await account.save()

        const [otpKeys, revokedKeys] = await Promise.all([
            this.cacheService.Keys({
                prefix: UserEmailKey({ email, subject: EmailSubjectEnum.FORGET_PASSWORD }),
            }),
            this.cacheService.Keys({
                prefix: this.tokenService.userBaseRevokedTokenId({ userId: account._id }),
            }),
        ]);

        const keysToDelete = [...(otpKeys ?? []), ...(revokedKeys ?? [])];

        // Delete the keys from the cache if there are any 
        if (keysToDelete.length > 0) {
            await this.cacheService.Del({ key: keysToDelete });
        }

        await this.notificationFCMService.removeFCMUser({ userId: account._id })

        return
    }

    async login({ email, password, FCM }: LoginDTO, issuer: string): Promise<ILoginResponse> {
        const account = await this.userRepository.findOne({
            filter: {
                email,
                provider: ProviderEnum.SYSTEM,
                confirmEmail: { $exists: true }
            },
            options: {},
        })
        if (!account) throw new NotFoundException('Invalid Email Or Password')

        //hash
        const match = await compare(password, account.password)
        if (!match) throw new NotFoundException('Invalid Email Or Password')

        //encryption    
        account.phone = await decryption(account.phone as string)

        await this.notificationFCMService.sendNotifications({
            tokens: await this.notificationFCMService.getFCMs({ userId: account._id }),
            notification: {
                title: 'Login ',
                body: " new login"
            }
        })
        if (FCM) {
            await this.notificationFCMService.sAdd({ userId: account._id, FCM })
        }

        //token access and refresh
        return await this.tokenService.createTokenCredentials({ user: account, issuer })
    }

    async routateToken(payload: JwtPayloadType, user: HUser, issuer: string, { FCM }: { FCM?: string }): Promise<ILoginResponse> {
        const AccessExpiresIn = (payload.iat + ACCESS_TOKEN_EXPIRES_IN) * 1000
        const CurrentTime = Date.now() + (30 * 60000)
        if (CurrentTime < AccessExpiresIn) throw new ConflictException('WE can not create new access credential while the current access token is still in valid duration')
        const data = await this.tokenService.createTokenCredentials({ user, issuer })
        await this.tokenService.createRevokedToken({ payload })
        if (FCM) {
            await this.notificationFCMService.sRem({ userId: user._id, FCM })
        }
        return data
    }

    async logOut(payload: JwtPayloadType, user: HUser, { action = LogOutEnum.DEVICE, FCM }: { action: LogOutEnum; FCM?: string }): Promise<void> {
        switch (action) {
            case LogOutEnum.ALL:
                user.changeCredentialTime = new Date()
                await user.save()
                await this.cacheService.Del({ key: await this.cacheService.Keys({ prefix: this.tokenService.userBaseRevokedTokenId({ userId: toObjectId(payload.sub) }) }) })
                await this.notificationFCMService.removeFCMUser({ userId: toObjectId(payload.sub) })
                break;
            default:
                await this.tokenService.createRevokedToken({ payload })
                if (FCM) {
                    await this.notificationFCMService.sRem({ userId: toObjectId(payload.sub), FCM: FCM as string })
                }
                break;
        }
        return
    }


}

export default new AuthenticationService()