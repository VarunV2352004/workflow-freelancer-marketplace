
import { Request, Response, NextFunction } from 'express';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';

export const toggleSavedProject = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const { projectId } = req.body;
        if (!projectId) throw new AppError('Project ID is required', 400);

        const existing = await prisma.savedProject.findUnique({
            where: {
                userId_projectId: {
                    userId: req.user.id,
                    projectId,
                },
            },
        });

        if (existing) {
            await prisma.savedProject.delete({
                where: { id: existing.id },
            });
            res.json({ saved: false });
        } else {
            await prisma.savedProject.create({
                data: {
                    userId: req.user.id,
                    projectId,
                },
            });
            res.json({ saved: true });
        }
    } catch (error) {
        next(error);
    }
};

export const getSavedProjects = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const savedProjects = await prisma.savedProject.findMany({
            where: { userId: req.user.id },
            include: {
                project: {
                    include: {
                        client: {
                            select: {
                                id: true,
                                email: true,
                                profile: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json(savedProjects);
    } catch (error) {
        next(error);
    }
};
