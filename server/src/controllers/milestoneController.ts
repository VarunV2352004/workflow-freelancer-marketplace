import { Request, Response, NextFunction } from 'express';
import { MilestoneStatus, TransactionType } from '@prisma/client';
import { z } from 'zod';
import prisma from '../config/db';
import { io } from '../app';
import { AppError } from '../utils/AppError';
import { recordTransaction } from '../services/paymentService';
import { recomputeUserMetrics } from '../utils/analyticsUtils';

const createMilestoneSchema = z.object({
    projectId: z.string().uuid(),
    title: z.string().min(3),
    description: z.string().min(5),
    amount: z.number().positive(),
    dueDate: z.string().datetime().optional(),
});

const deliverSchema = z.object({
    deliverableUrl: z.string().url().optional(),
    attachments: z.array(z.string()).optional(),
});

const ensureProjectParticipant = async (projectId: string, userId: string) => {
    const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: {
            clientId: true,
            assignedFreelancerId: true,
        },
    });

    if (!project) throw new AppError('Project not found', 404);
    if (project.clientId !== userId && project.assignedFreelancerId !== userId) {
        throw new AppError('Not authorized for this project', 403);
    }
    return project;
};

export const listMilestones = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        await ensureProjectParticipant(req.params.projectId, req.user.id);

        const milestones = await prisma.milestone.findMany({
            where: { projectId: req.params.projectId },
            orderBy: { createdAt: 'asc' },
        });
        res.json(milestones);
    } catch (error) {
        next(error);
    }
};

export const createMilestone = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const payload = createMilestoneSchema.parse({
            ...req.body,
            amount: Number(req.body.amount),
        });

        const project = await prisma.project.findUnique({
            where: { id: payload.projectId },
        });

        if (!project) throw new AppError('Project not found', 404);
        if (project.clientId !== req.user.id) {
            throw new AppError('Only the project owner can create milestones', 403);
        }

        const milestone = await prisma.milestone.create({
            data: {
                projectId: payload.projectId,
                title: payload.title,
                description: payload.description,
                amount: payload.amount,
                dueDate: payload.dueDate ? new Date(payload.dueDate) : undefined,
            },
        });

        res.status(201).json(milestone);
    } catch (error) {
        next(error);
    }
};

const getMilestoneForAction = async (id: string) => {
    const milestone = await prisma.milestone.findUnique({
        where: { id },
        include: {
            project: {
                include: {
                    client: { include: { profile: true } },
                    assignedFreelancer: { include: { profile: true } }
                }
            },
        },
    });
    if (!milestone) throw new AppError('Milestone not found', 404);
    return milestone;
};

export const fundMilestone = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const milestone = await getMilestoneForAction(req.params.id);

        if (milestone.project.clientId !== req.user.id) {
            throw new AppError('Only the project owner can fund milestones', 403);
        }

        if (milestone.status !== MilestoneStatus.PENDING) {
            throw new AppError('Milestone already funded', 400);
        }

        const updated = await prisma.milestone.update({
            where: { id: milestone.id },
            data: {
                status: MilestoneStatus.FUNDED,
                fundedAt: new Date(),
            },
        });

        await recordTransaction({
            userId: req.user.id,
            amount: Number(milestone.amount),
            type: TransactionType.ESCROW_FUND,
            milestoneId: milestone.id,
            projectId: milestone.projectId,
            reference: `Milestone funded ${milestone.title}`,
        });

        if (milestone.project.assignedFreelancerId) {
            await prisma.notification.create({
                data: {
                    userId: milestone.project.assignedFreelancerId,
                    type: 'MILESTONE',
                    content: `Milestone "${milestone.title}" has been funded`,
                    link: `/projects/${milestone.projectId}`,
                },
            });
            io.emit('notification', { userId: milestone.project.assignedFreelancerId });

            // Send email to freelancer
            if (milestone.project.assignedFreelancer?.email) {
                import('../services/emailService').then(({ sendEmail }) => {
                    sendEmail(milestone.project.assignedFreelancer!.email, 'milestoneFunded', {
                        freelancerName: milestone.project.assignedFreelancer?.profile?.firstName || 'Freelancer',
                        clientName: milestone.project.client.profile?.firstName || 'Client',
                        projectTitle: milestone.project.title,
                        amount: Number(milestone.amount),
                        milestoneTitle: milestone.title,
                        link: `${process.env.CLIENT_URL || 'http://localhost:5173'}/projects/${milestone.projectId}`
                    });
                }).catch(err => console.error('Failed to send milestone funded email:', err));
            }
        }

        // Update client analytics (spend)
        await recomputeUserMetrics(req.user.id);

        res.json(updated);
    } catch (error) {
        next(error);
    }
};

export const deliverMilestone = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const payload = deliverSchema.parse(req.body);
        const milestone = await getMilestoneForAction(req.params.id);

        if (milestone.project.assignedFreelancerId !== req.user.id) {
            throw new AppError('Only the assigned freelancer can deliver milestones', 403);
        }

        if (milestone.status !== MilestoneStatus.FUNDED) {
            throw new AppError('Milestone must be funded before delivery', 400);
        }

        const updated = await prisma.milestone.update({
            where: { id: milestone.id },
            data: {
                status: MilestoneStatus.DELIVERED,
                deliveredAt: new Date(),
                deliverableUrl: payload.deliverableUrl,
                attachments: payload.attachments || [],
            },
        });

        await prisma.notification.create({
            data: {
                userId: milestone.project.clientId,
                type: 'MILESTONE',
                content: `Milestone "${milestone.title}" has been delivered`,
                link: `/projects/${milestone.projectId}`,
            },
        });
        io.emit('notification', { userId: milestone.project.clientId });

        res.json(updated);
    } catch (error) {
        next(error);
    }
};

export const approveMilestone = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const milestone = await getMilestoneForAction(req.params.id);

        if (milestone.project.clientId !== req.user.id) {
            throw new AppError('Only the project owner can approve milestones', 403);
        }

        if (milestone.status !== MilestoneStatus.DELIVERED) {
            throw new AppError('Milestone must be delivered before approval', 400);
        }

        const updated = await prisma.milestone.update({
            where: { id: milestone.id },
            data: {
                status: MilestoneStatus.APPROVED,
                approvedAt: new Date(),
            },
        });

        await recordTransaction({
            userId: milestone.project.assignedFreelancerId || req.user.id,
            amount: Number(milestone.amount),
            type: TransactionType.RELEASE,
            milestoneId: milestone.id,
            projectId: milestone.projectId,
            reference: `Milestone released ${milestone.title}`,
        });

        if (milestone.project.assignedFreelancerId) {
            await prisma.notification.create({
                data: {
                    userId: milestone.project.assignedFreelancerId,
                    type: 'MILESTONE',
                    content: `Milestone "${milestone.title}" has been approved and funds released`,
                    link: `/projects/${milestone.projectId}`,
                },
            });
            io.emit('notification', { userId: milestone.project.assignedFreelancerId });

            // Send email to freelancer
            if (milestone.project.assignedFreelancer?.email) {
                import('../services/emailService').then(({ sendEmail }) => {
                    sendEmail(milestone.project.assignedFreelancer!.email, 'milestoneReleased', {
                        freelancerName: milestone.project.assignedFreelancer?.profile?.firstName || 'Freelancer',
                        clientName: milestone.project.client.profile?.firstName || 'Client',
                        projectTitle: milestone.project.title,
                        amount: Number(milestone.amount),
                        milestoneTitle: milestone.title,
                        link: `${process.env.CLIENT_URL || 'http://localhost:5173'}/projects/${milestone.projectId}`
                    });
                }).catch(err => console.error('Failed to send milestone released email:', err));
            }
        }

        // Update analytics for both parties
        if (milestone.project.assignedFreelancerId) {
            await recomputeUserMetrics(milestone.project.assignedFreelancerId);
        }
        await recomputeUserMetrics(req.user.id);

        res.json(updated);
    } catch (error) {
        next(error);
    }
};

