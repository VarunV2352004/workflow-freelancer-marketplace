import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Role } from '@prisma/client';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';

export const getAdminStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user || req.user.role !== Role.ADMIN) throw new AppError('Unauthorized', 401);

        const [users, projects, proposals, milestones] = await prisma.$transaction([
            prisma.user.count(),
            prisma.project.count(),
            prisma.proposal.count(),
            prisma.milestone.count(),
        ]);

        const projectsByStatus = await prisma.project.groupBy({
            by: ['status'],
            _count: true,
        });

        const totalVolumeResult = await prisma.transaction.aggregate({
            where: { type: 'RELEASE' },
            _sum: { amount: true },
        });

        res.json({
            users,
            projects,
            proposals,
            milestones,
            projectsByStatus,
            totalVolume: totalVolumeResult._sum.amount || 0,
        });
    } catch (error) {
        next(error);
    }
};

export const listUsers = async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const users = await prisma.user.findMany({
            include: { profile: true },
            orderBy: { createdAt: 'desc' },
        });
        res.json(users);
    } catch (error) {
        next(error);
    }
};

export const listProjects = async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const projects = await prisma.project.findMany({
            include: {
                client: { select: { email: true } },
                assignedFreelancer: { select: { email: true } },
                proposals: true,
            },
            orderBy: { createdAt: 'desc' },
        });
        res.json(projects);
    } catch (error) {
        next(error);
    }
};

const updateRoleSchema = z.object({
    role: z.nativeEnum(Role),
});

export const updateUserRole = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const payload = updateRoleSchema.parse(req.body);

        if (req.user?.id === req.params.id) {
            throw new AppError('Cannot change your own role', 400);
        }

        const user = await prisma.user.update({
            where: { id: req.params.id },
            data: { role: payload.role },
        });

        res.json(user);
    } catch (error) {
        next(error);
    }
};

export const toggleUserBlock = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (req.user?.id === req.params.id) {
            throw new AppError('Cannot block yourself', 400);
        }

        const user = await prisma.user.findUnique({ where: { id: req.params.id } });
        if (!user) throw new AppError('User not found', 404);

        const updatedUser = await prisma.user.update({
            where: { id: req.params.id },
            data: { isBlocked: !user.isBlocked },
        });

        res.json(updatedUser);
    } catch (error) {
        next(error);
    }
};

