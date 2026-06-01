import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';
import { DisputeStatus } from '@prisma/client';

const createDisputeSchema = z.object({
    reportedId: z.string().uuid().optional(),
    projectId: z.string().uuid().optional(),
    reason: z.string().min(5),
    description: z.string().min(10),
});

export const createDispute = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const payload = createDisputeSchema.parse(req.body);

        const dispute = await prisma.dispute.create({
            data: {
                reporterId: req.user.id,
                reportedId: payload.reportedId,
                projectId: payload.projectId,
                reason: payload.reason,
                description: payload.description,
            },
        });

        res.status(201).json(dispute);
    } catch (error) {
        next(error);
    }
};

export const getDisputes = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // Admin only
        const disputes = await prisma.dispute.findMany({
            include: {
                reporter: { select: { id: true, email: true, profile: true } },
                reported: { select: { id: true, email: true, profile: true } },
                project: { select: { id: true, title: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json(disputes);
    } catch (error) {
        next(error);
    }
};

const resolveDisputeSchema = z.object({
    status: z.nativeEnum(DisputeStatus),
    resolution: z.string().optional(),
});

export const resolveDispute = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const payload = resolveDisputeSchema.parse(req.body);

        const dispute = await prisma.dispute.update({
            where: { id: req.params.id },
            data: {
                status: payload.status,
                resolution: payload.resolution,
            },
        });

        res.json(dispute);
    } catch (error) {
        next(error);
    }
};
