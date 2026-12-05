import multer from "multer";
import { randomUUID } from 'node:crypto'
import { resolve } from "node:path";
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { fileTypeFromBuffer } from 'file-type'
import { BadRequestException } from "../../exception";
import { Request } from "express";
import { StorageApproachEnum } from "../../enum";
import { tmpdir } from 'node:os'
import { IFile } from "../../types";


export const fileValidation = {
    image: ['image/png', 'image/jpeg', 'image/gif'],
    files: ['application/pdf', 'application/json']
}

export const localFileUpload = ({
    maxFileSize = 5,
    storageApproach = StorageApproachEnum.MEMORY
}: {
    maxFileSize?: number,
    storageApproach?: StorageApproachEnum
}) => {
    const storage = storageApproach == StorageApproachEnum.MEMORY ? multer.memoryStorage() : multer.diskStorage({
        destination(req, file, callback) {
            callback(null, tmpdir())
        },
        filename(req, file, callback) {
            callback(null, randomUUID() + file.originalname)
        },
    })
    return multer({ storage, limits: { fileSize: maxFileSize * 1024 * 1024 } })
}

export const processFile = async ({ customPath = 'general', file, validation }: { customPath?: string, file: IFile, validation: string[] }) => {

    if (file.path) {
        file.buffer = await readFile(file.path)
    }

    const result = await fileTypeFromBuffer(file.buffer)

    if (!result || !validation.includes(result.mime)) {
        await unlink(file.path)
        throw new BadRequestException("Invalid File Formate")
    } else {
        // await mkdir(resolve(`./assets/${customPath}`), { recursive: true })
        // const uniqueFilePath = `assets/${customPath}/${randomUUID()}.${result.ext}`
        // await writeFile(resolve(`./${uniqueFilePath}`), file.buffer)
        if (file.path) {
            await unlink(file.path)
        }
        // file.path = uniqueFilePath
        return file
    }
}

export const processFiles = async ({ customPath = 'general', files, validation = [] }: { customPath?: string, files: IFile[], validation: string[] }) => {
    const assets = []
    for (const file of files) {
        const uploadedFile = await processFile({ customPath, file, validation })
        assets.push(uploadedFile)
    }
    return assets
}

export const processFilelds = async ({ customPath = 'general', fields, validation }: { customPath?: string, fields: Record<string, IFile[]>, validation: string[] }) => {
    const assets = []
    for (const field of Object.keys(fields)) {
        const files = await processFiles({ customPath, files: fields[field] as IFile[], validation })
        assets.push(field, files)
    }
    return assets
}

export const processMulterUpload = async ({ req, customPath = 'general', validation = [] }: { req: Request, customPath?: string, validation: string[] }) => {

    if (req.file) {
        await processFile({ customPath, file: req.file, validation })
    } else if (Array.isArray(req.files)) {
        await processFiles({ customPath, files: req.files, validation })
    } else if (typeof req.files === 'object' && Object.keys(req.files).length) {
        await processFilelds({ customPath, fields: req.files, validation })
    }

}

