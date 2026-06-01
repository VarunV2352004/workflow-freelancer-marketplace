import { Request, Response, NextFunction } from 'express';
import { TransactionStatus, TransactionType } from '@prisma/client';
import { z } from 'zod';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';

const manualPaymentSchema = z.object({
    amount: z.number().positive(),
    description: z.string().optional(),
});

export const processPayment = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const payload = manualPaymentSchema.parse({
            ...req.body,
            amount: Number(req.body.amount),
        });

        const transaction = await prisma.transaction.create({
            data: {
                userId: req.user.id,
                amount: payload.amount,
                type: TransactionType.PAYMENT,
                status: TransactionStatus.COMPLETED,
                reference: payload.description,
            },
        });

        res.status(201).json({ success: true, transaction });
    } catch (error) {
        next(error);
    }
};

export const getTransactions = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const transactions = await prisma.transaction.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: 'desc' },
        });
        res.json(transactions);
    } catch (error) {
        next(error);
    }
};

export const getProjectEscrowSummary = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const project = await prisma.project.findUnique({
            where: { id: req.params.projectId },
        });

        if (!project) throw new AppError('Project not found', 404);

        const canView =
            project.clientId === req.user.id || project.assignedFreelancerId === req.user.id;

        if (!canView) throw new AppError('Not authorized', 403);

        const transactions = await prisma.transaction.findMany({
            where: { projectId: project.id },
        });

        const funded = transactions
            .filter((t) => t.type === TransactionType.ESCROW_FUND)
            .reduce((sum, tx) => sum + Number(tx.amount), 0);
        const released = transactions
            .filter((t) => t.type === TransactionType.RELEASE)
            .reduce((sum, tx) => sum + Number(tx.amount), 0);

        res.json({
            funded,
            released,
            balance: funded - released,
            transactions,
        });
    } catch (error) {
        next(error);
    }
};
