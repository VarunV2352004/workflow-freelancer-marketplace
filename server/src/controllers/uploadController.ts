import { Request, Response, NextFunction } from 'express';
import { persistUploadedFile } from '../lib/storage';
import { AppError } from '../utils/AppError';

import prisma from '../config/db';
import { Role } from '@prisma/client';

export const handleFileUpload = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.file) {
            throw new AppError('No file uploaded', 400);
        }

        if (!req.user) {
            throw new AppError('Unauthorized', 401);
        }

        const url = await persistUploadedFile(req.file);

        const { projectId, proposalId, milestoneId, accessRole } = req.body;

        const file = await prisma.file.create({
            data: {
                url,
                name: req.file.originalname,
                mimeType: req.file.mimetype,
                size: req.file.size,
                ownerId: req.user.id,
                projectId: projectId || undefined,
                proposalId: proposalId || undefined,
                milestoneId: milestoneId || undefined,
                accessRole: accessRole ? (accessRole as Role) : undefined,
                isPublic: !accessRole,
            },
        });

        res.status(201).json(file);
    } catch (error) {
        next(error);
    }
};

