import { config } from 'dotenv'
import { resolve } from 'node:path'

config({ path: resolve(`.env.${process.env.NODE_ENV ?? "development"}`) })


export const PORT: number = parseInt(process.env.PORT ?? "9000") as number
export const DB_URI: string = process.env.DB_URI as string
export const DB_URI_LOCAL: string = process.env.DB_URI_LOCAL as string
export const REDIS_URI: string = process.env.REDIS_URI as string

export const NODE_ENV: string = process.env.NODE_ENV ?? "development";

export const ENC_IV: number = parseInt(process.env.ENC_IV ?? "16") as number
export const ENC_KEY: string = process.env.ENC_KEY as string

export const ACCESS_ADMIN_TOKEN_SEGNATURE: string = process.env.ACCESS_ADMIN_TOKEN_SEGNATURE as string
export const ACCESS_USER_TOKEN_SEGNATURE: string = process.env.ACCESS_USER_TOKEN_SEGNATURE as string
export const ACCESS_TOKEN_EXPIRES_IN: number = parseInt(process.env.ACCESS_TOKEN_EXPIRES_IN ?? "1800") as number

export const REFRESH_ADMIN_TOKEN_SEGNATURE: string = process.env.REFRESH_ADMIN_TOKEN_SEGNATURE as string
export const REFRESH_USER_TOKEN_SEGNATURE: string = process.env.REFRESH_USER_TOKEN_SEGNATURE as string
export const REFRESH_TOKEN_EXPIRES_IN: number = parseInt(process.env.REFRESH_TOKEN_EXPIRES_IN ?? "31536000") as number

export const WEB_CLIENT_IDS: string = process.env.WEB_CLIENT_IDS as string

export const APP_PASSWORD: string = process.env.APP_PASSWORD as string
export const APP_EMAIL: string = process.env.APP_EMAIL as string
export const APP_NAME: string = process.env.APP_NAME as string


export const FACEBOOK: string = process.env.FACEBOOK as string
export const TWITTER: string = process.env.TWITTER as string
export const INSTAGRAM: string = process.env.INSTAGRAM as string

export const ORIGIN: string[] = process.env.ORIGIN?.split(',') || []


export const AWS_ACCESS_KEY_ID: string = process.env.AWS_ACCESS_KEY_ID as string
export const AWS_ACCESS_SECRET_KEY: string = process.env.AWS_ACCESS_SECRET_KEY as string
export const AWS_REGION: string = process.env.AWS_REGION as string
export const AWS_BUCKET_NAME: string = process.env.AWS_BUCKET_NAME as string
export const AWS_ExpiresIn: number = parseInt(process.env.AWS_ExpiresIn ?? "1800") as number


