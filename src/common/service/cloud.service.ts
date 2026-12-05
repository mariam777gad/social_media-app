import { CompleteMultipartUploadCommandOutput, DeleteObjectCommand, DeleteObjectCommandOutput, DeleteObjectsCommand, DeleteObjectsCommandOutput, GetObjectCommand, GetObjectCommandOutput, ListObjectsV2Command, ListObjectsV2CommandOutput, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { APP_NAME, AWS_ACCESS_KEY_ID, AWS_ACCESS_SECRET_KEY, AWS_BUCKET_NAME, AWS_ExpiresIn, AWS_REGION } from "../../config.js";
import { randomUUID } from "node:crypto";
import { BadRequestException } from "../exception";
import { IFile } from "../types";
import { Progress, Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export class CloudService {

    private clint: S3Client
    constructor() {
        this.clint = new S3Client({
            region: AWS_REGION,
            credentials: {
                accessKeyId: AWS_ACCESS_KEY_ID,
                secretAccessKey: AWS_ACCESS_SECRET_KEY
            }
        })
    }

    getKey({ file, path = 'general' }: { file: IFile, path: string }): string {
        return `${APP_NAME}/${path}/${randomUUID()}_${file.originalname}`
    }

    async createPreSignedUploadAssetLink({
        Bucket = AWS_BUCKET_NAME,
        path = 'general',
        ContentType,
        Originalname,
        expiresIn = AWS_ExpiresIn
    }: {
        Bucket?: string,
        path?: string,
        ContentType?: string,
        Originalname?: string,
        expiresIn?: number
    }): Promise<{ url: string, Key: string }> {

        const command = new PutObjectCommand({
            Bucket,
            Key: this.getKey({ path, file: { originalname: Originalname } as IFile }),
            ContentType
        })

        if (!command.input.Key) {
            throw new BadRequestException('fail to upload this asset')
        }
        const url = await getSignedUrl(this.clint, command, { expiresIn })
        return { url, Key: command.input.Key }
    }

    async createPreSignedFeatchAssetLink({
        Bucket = AWS_BUCKET_NAME,
        Key,
        expiresIn = AWS_ExpiresIn,
        download = "false",
        filename,
    }: {
        Bucket?: string,
        Key: string,
        expiresIn?: number,
        download?: "true" | "false",
        filename?: string | undefined
    }): Promise<string> {

        const command = new GetObjectCommand({
            Bucket,
            Key,
            ResponseContentDisposition: download == "true" ? `attachment; filename="${filename}"` : undefined,
        })
        
        return await getSignedUrl(this.clint, command, { expiresIn })
    }

    async uploadAsset({
        Bucket = AWS_BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        file,
        path = 'general'
    }: {
        Bucket?: string,
        ACL?: ObjectCannedACL,
        file: IFile,
        path?: string
    }): Promise<string> {

        const command = new PutObjectCommand({
            Bucket,
            Key: this.getKey({ path, file }),
            ACL,
            Body: file.buffer,
            ContentType: file.mimetype
        })

        if (!command.input.Key) {
            throw new BadRequestException('fail to upload this asset')
        }
        await this.clint.send(command)

        return command.input.Key
    }

    async uploadLargeAsset({
        Bucket = AWS_BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        file,
        path = 'general',
        partSize = 5
    }: {
        Bucket?: string,
        ACL?: ObjectCannedACL,
        file: IFile,
        path?: string,
        partSize?: number
    }): Promise<CompleteMultipartUploadCommandOutput> {

        const upload = new Upload({
            client: this.clint,
            params: {
                Bucket,
                Key: this.getKey({ path, file }),
                ACL,
                Body: file.buffer,
                ContentType: file.mimetype
            },
            partSize: partSize * 1024 * 1024
        })

        upload.on("httpUploadProgress", (process: Progress) => {
            console.log(`File Uploaded is ${(process.loaded as number) / (process.total as number) * 100} %`);

        })

        return await upload.done()
    }

    async uploadAssets({
        Bucket = AWS_BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        files,
        path = 'general'
    }: {
        Bucket?: string,
        ACL?: ObjectCannedACL,
        files: IFile[],
        path?: string
    }): Promise<string[]> {
        return await Promise.all(files.map((file) => this.uploadAsset({ file, ACL, Bucket, path })))
    }

    async uploadLargeAssets({
        Bucket = AWS_BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        files,
        path = 'general',
        partSize = 5
    }: {
        Bucket?: string,
        ACL?: ObjectCannedACL,
        files: IFile[],
        path?: string,
        partSize?: number
    }): Promise<string[]> {
        const result = await Promise.all(files.map((file) => this.uploadLargeAsset({ file, ACL, Bucket, path, partSize })))
        return result.map(ele => ele.Key) as string[]
    }

    async getAsset({
        Bucket = AWS_BUCKET_NAME,
        Key
    }: {
        Bucket?: string,
        Key: string
    }): Promise<GetObjectCommandOutput> {

        const command = new GetObjectCommand({
            Bucket,
            Key
        })

        return await this.clint.send(command)

    }

    async deleteAsset({
        Bucket = AWS_BUCKET_NAME,
        Key
    }: {
        Bucket?: string,
        Key: string
    }): Promise<DeleteObjectCommandOutput> {

        const command = new DeleteObjectCommand({
            Bucket,
            Key
        })

        return await this.clint.send(command)

    }

    async deleteAssets({
        Bucket = AWS_BUCKET_NAME,
        Keys
    }: {
        Bucket?: string,
        Keys: string[]
    }): Promise<DeleteObjectsCommandOutput> {

        const command = new DeleteObjectsCommand({
            Bucket,
            Delete: {
                Objects: Keys.map(key => { return { Key: key } })
            }
        })

        return await this.clint.send(command)

    }

    async listFolderDirs({
        Bucket = AWS_BUCKET_NAME,
        Prefix
    }: {
        Bucket?: string,
        Prefix: string
    }): Promise<ListObjectsV2CommandOutput> {

        const command = new ListObjectsV2Command({
            Bucket,
            Prefix: `${APP_NAME}/${Prefix}`
        })

        return await this.clint.send(command)

    }

    async deleteFolderByPrefix({
        Bucket = AWS_BUCKET_NAME,
        Prefix
    }: {
        Bucket?: string,
        Prefix: string
    }): Promise<DeleteObjectsCommandOutput> {
        const { Contents } = await this.listFolderDirs({ Prefix, Bucket })
        const Keys = Contents?.map(ele => ele.Key as string) || []
        return await this.deleteAssets({ Bucket, Keys })
    }

}

export const cloudService = new CloudService()