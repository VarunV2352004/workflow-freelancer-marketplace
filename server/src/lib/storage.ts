import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storageDriver = (process.env.STORAGE_DRIVER || 'local').toLowerCase();

let storage: multer.StorageEngine;

if (storageDriver === 's3') {
    storage = multer.memoryStorage();
} else {
    storage = multer.diskStorage({
        destination: (_req, _file, cb) => {
            cb(null, uploadsDir);
        },
        filename: (_req, file, cb) => {
            const unique = `${Date.now()}-${crypto.randomUUID()}${path.extname(file.originalname)}`;
            cb(null, unique);
        },
    });
}

export const upload = multer({
    storage,
    limits: {
        fileSize: 15 * 1024 * 1024,
    },
});

const s3Client =
    storageDriver === 's3'
        ? new S3Client({
            region: process.env.S3_REGION || 'us-east-1',
            endpoint: process.env.S3_ENDPOINT,
            forcePathStyle: true,
            credentials: {
                accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
                secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
            },
        })
        : null;

const bucket = process.env.S3_BUCKET || 'freelancer-marketplace';

export const persistUploadedFile = async (file: Express.Multer.File) => {
    if (storageDriver === 's3' && s3Client) {
        const key = `${process.env.S3_BASE_PATH || 'uploads'}/${Date.now()}-${file.originalname}`;
        const command = new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
        });

        await s3Client.send(command);

        const publicBase =
            process.env.S3_PUBLIC_URL || `${process.env.S3_ENDPOINT}/${bucket}`;

        return `${publicBase}/${key}`;
    }

    const baseUrl = process.env.API_URL
        ? process.env.API_URL.replace('/api', '')
        : 'http://localhost:5001';

    return `${baseUrl}/uploads/${file.filename}`;
};

