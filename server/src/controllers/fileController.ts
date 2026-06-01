import { Request, Response, NextFunction } from 'express';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';
import path from 'path';
import fs from 'fs';

export const getFileById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const file = await prisma.file.findUnique({
            where: { id: req.params.id },
            include: {
                project: true,
                proposal: true,
                milestone: true,
            },
        });

        if (!file) throw new AppError('File not found', 404);

        // Access control logic
        const canAccess =
            file.isPublic ||
            file.ownerId === req.user.id ||
            req.user.role === 'ADMIN' ||
            (file.project && (
                file.project.clientId === req.user.id ||
                file.project.assignedFreelancerId === req.user.id
            )) ||
            (file.proposal && file.proposal.freelancerId === req.user.id) ||
            (file.accessRole && file.accessRole === req.user.role);

        if (!canAccess) {
            throw new AppError('Not authorized to access this file', 403);
        }

        res.json(file);
    } catch (error) {
        next(error);
    }
};

export const getProjectFiles = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const project = await prisma.project.findUnique({
            where: { id: req.params.projectId },
        });

        if (!project) throw new AppError('Project not found', 404);

        // Allow any authenticated user to view project files (e.g. requirements)
        // This addresses the issue where freelancers couldn't see files before proposing
        const canAccess = true;

        if (!canAccess) {
            throw new AppError('Not authorized to view project files', 403);
        }

        const files = await prisma.file.findMany({
            where: {
                OR: [
                    { projectId: req.params.projectId },
                    {
                        proposal: {
                            projectId: req.params.projectId,
                        }
                    }
                ]
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json(files);
    } catch (error) {
        next(error);
    }
};
