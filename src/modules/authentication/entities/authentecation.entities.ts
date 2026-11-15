
export interface ILoginResponse { accessToken: string; refreshToken: string }

export interface ISignUpWithGmailResponse {
    status: number;
    tokens: ILoginResponse
}