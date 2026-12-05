"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cloudService = exports.CloudService = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const config_js_1 = require("../../config.js");
const node_crypto_1 = require("node:crypto");
const exception_1 = require("../exception");
const lib_storage_1 = require("@aws-sdk/lib-storage");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
class CloudService {
    clint;
    constructor() {
        this.clint = new client_s3_1.S3Client({
            region: config_js_1.AWS_REGION,
            credentials: {
                accessKeyId: config_js_1.AWS_ACCESS_KEY_ID,
                secretAccessKey: config_js_1.AWS_ACCESS_SECRET_KEY
            }
        });
    }
    getKey({ file, path = 'general' }) {
        return `${config_js_1.APP_NAME}/${path}/${(0, node_crypto_1.randomUUID)()}_${file.originalname}`;
    }
    async createPreSignedUploadAssetLink({ Bucket = config_js_1.AWS_BUCKET_NAME, path = 'general', ContentType, Originalname, expiresIn = config_js_1.AWS_ExpiresIn }) {
        const command = new client_s3_1.PutObjectCommand({
            Bucket,
            Key: this.getKey({ path, file: { originalname: Originalname } }),
            ContentType
        });
        if (!command.input.Key) {
            throw new exception_1.BadRequestException('fail to upload this asset');
        }
        const url = await (0, s3_request_presigner_1.getSignedUrl)(this.clint, command, { expiresIn });
        return { url, Key: command.input.Key };
    }
    async createPreSignedFeatchAssetLink({ Bucket = config_js_1.AWS_BUCKET_NAME, Key, expiresIn = config_js_1.AWS_ExpiresIn, download = "false", filename, }) {
        const command = new client_s3_1.GetObjectCommand({
            Bucket,
            Key,
            ResponseContentDisposition: download == "true" ? `attachment; filename="${filename}"` : undefined,
        });
        return await (0, s3_request_presigner_1.getSignedUrl)(this.clint, command, { expiresIn });
    }
    async uploadAsset({ Bucket = config_js_1.AWS_BUCKET_NAME, ACL = client_s3_1.ObjectCannedACL.private, file, path = 'general' }) {
        const command = new client_s3_1.PutObjectCommand({
            Bucket,
            Key: this.getKey({ path, file }),
            ACL,
            Body: file.buffer,
            ContentType: file.mimetype
        });
        if (!command.input.Key) {
            throw new exception_1.BadRequestException('fail to upload this asset');
        }
        await this.clint.send(command);
        return command.input.Key;
    }
    async uploadLargeAsset({ Bucket = config_js_1.AWS_BUCKET_NAME, ACL = client_s3_1.ObjectCannedACL.private, file, path = 'general', partSize = 5 }) {
        const upload = new lib_storage_1.Upload({
            client: this.clint,
            params: {
                Bucket,
                Key: this.getKey({ path, file }),
                ACL,
                Body: file.buffer,
                ContentType: file.mimetype
            },
            partSize: partSize * 1024 * 1024
        });
        upload.on("httpUploadProgress", (process) => {
            console.log(`File Uploaded is ${process.loaded / process.total * 100} %`);
        });
        return await upload.done();
    }
    async uploadAssets({ Bucket = config_js_1.AWS_BUCKET_NAME, ACL = client_s3_1.ObjectCannedACL.private, files, path = 'general' }) {
        return await Promise.all(files.map((file) => this.uploadAsset({ file, ACL, Bucket, path })));
    }
    async uploadLargeAssets({ Bucket = config_js_1.AWS_BUCKET_NAME, ACL = client_s3_1.ObjectCannedACL.private, files, path = 'general', partSize = 5 }) {
        const result = await Promise.all(files.map((file) => this.uploadLargeAsset({ file, ACL, Bucket, path, partSize })));
        return result.map(ele => ele.Key);
    }
    async getAsset({ Bucket = config_js_1.AWS_BUCKET_NAME, Key }) {
        const command = new client_s3_1.GetObjectCommand({
            Bucket,
            Key
        });
        return await this.clint.send(command);
    }
    async deleteAsset({ Bucket = config_js_1.AWS_BUCKET_NAME, Key }) {
        const command = new client_s3_1.DeleteObjectCommand({
            Bucket,
            Key
        });
        return await this.clint.send(command);
    }
    async deleteAssets({ Bucket = config_js_1.AWS_BUCKET_NAME, Keys }) {
        const command = new client_s3_1.DeleteObjectsCommand({
            Bucket,
            Delete: {
                Objects: Keys.map(key => { return { Key: key }; })
            }
        });
        return await this.clint.send(command);
    }
    async listFolderDirs({ Bucket = config_js_1.AWS_BUCKET_NAME, Prefix }) {
        const command = new client_s3_1.ListObjectsV2Command({
            Bucket,
            Prefix: `${config_js_1.APP_NAME}/${Prefix}`
        });
        return await this.clint.send(command);
    }
    async deleteFolderByPrefix({ Bucket = config_js_1.AWS_BUCKET_NAME, Prefix }) {
        const { Contents } = await this.listFolderDirs({ Prefix, Bucket });
        const Keys = Contents?.map(ele => ele.Key) || [];
        return await this.deleteAssets({ Bucket, Keys });
    }
}
exports.CloudService = CloudService;
exports.cloudService = new CloudService();
