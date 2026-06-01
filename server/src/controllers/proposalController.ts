import { Request, Response, NextFunction } from 'express';
import { ProposalStatus, ProjectStatus } from '@prisma/client';
import { z } from 'zod';
import prisma from '../config/db';
import { io } from '../app';
import { AppError } from '../utils/AppError';
import { recomputeUserMetrics } from '../utils/analyticsUtils';

const proposalSchema = z.object({
    projectId: z.string().uuid(),
    bidAmount: z.number().positive(),
    coverLetter: z.string().min(20),
});

export const createProposal = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const payload = proposalSchema.parse({
            ...req.body,
            bidAmount: Number(req.body.bidAmount),
        });

        const project = await prisma.project.findUnique({
            where: { id: payload.projectId },
            include: {
                client: {
                    include: { profile: true }
                }
            }
        });
        if (!project) throw new AppError('Project not found', 404);

        if (project.clientId === req.user.id) {
            throw new AppError('Clients cannot bid on their own projects', 400);
        }

        const existingProposal = await prisma.proposal.findFirst({
            where: {
                projectId: payload.projectId,
                freelancerId: req.user.id,
            },
        });

        if (existingProposal) {
            throw new AppError('You already submitted a proposal for this project', 400);
        }

        const proposal = await prisma.proposal.create({
            data: {
                projectId: payload.projectId,
                freelancerId: req.user.id,
                bidAmount: payload.bidAmount,
                coverLetter: payload.coverLetter,
            },
        });

        // Fetch freelancer profile for email
        const freelancer = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: { profile: true }
        });

        // Send email notification to client
        if (project.client?.email && freelancer?.profile) {
            import('../services/emailService').then(({ sendEmail }) => {
                sendEmail(project.client.email, 'newProposal', {
                    clientName: project.client.profile?.firstName || 'Client',
                    freelancerName: freelancer.profile?.firstName || 'Freelancer',
                    projectTitle: project.title,
                    link: `${process.env.CLIENT_URL || 'http://localhost:5173'}/projects/${project.id}`
                });
            }).catch(err => console.error('Failed to send proposal email:', err));
        }

        res.status(201).json(proposal);
    } catch (error) {
        next(error);
    }
};

export const getProposalsByProject = async (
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

        if (!canView) {
            throw new AppError('Not authorized to view proposals for this project', 403);
        }

        const proposals = await prisma.proposal.findMany({
            where: { projectId: req.params.projectId },
            include: {
                freelancer: {
                    select: {
                        id: true,
                        email: true,
                        profile: true,
                    },
                },
            },
        });

        res.json(proposals);
    } catch (error) {
        next(error);
    }
};

export const getMyProposals = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const proposals = await prisma.proposal.findMany({
            where: { freelancerId: req.user.id },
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
        });
        res.json(proposals);
    } catch (error) {
        next(error);
    }
};

export const acceptProposal = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const proposal = await prisma.proposal.findUnique({
            where: { id: req.params.id },
            include: { project: true },
        });

        if (!proposal) throw new AppError('Proposal not found', 404);

        if (proposal.project.clientId !== req.user.id) {
            throw new AppError('Not authorized', 403);
        }

        const updatedProposal = await prisma.proposal.update({
            where: { id: req.params.id },
            data: { status: ProposalStatus.ACCEPTED },
        });

        await prisma.project.update({
            where: { id: proposal.projectId },
            data: {
                status: ProjectStatus.IN_PROGRESS,
                assignedFreelancerId: proposal.freelancerId,
            },
        });

        await prisma.proposal.updateMany({
            where: {
                projectId: proposal.projectId,
                id: { not: req.params.id },
            },
            data: { status: ProposalStatus.REJECTED },
        });

        // Notify Freelancer
        await prisma.notification.create({
            data: {
                userId: proposal.freelancerId,
                type: 'PROPOSAL',
                content: `Your proposal for "${proposal.project.title}" has been accepted!`,
                link: `/projects/${proposal.projectId}`,
            },
        });

        io.emit('notification', { userId: proposal.freelancerId });

        // Log analytics event for proposal acceptance
        try {
            await prisma.event.create({
                data: {
                    type: 'PROPOSAL_ACCEPTED',
                    userId: proposal.freelancerId,
                    projectId: proposal.projectId,
                    metadata: {
                        amount: Number(proposal.bidAmount),
                        proposalId: proposal.id,
                        clientId: req.user.id
                    },
                },
            });
        } catch (err) {
            console.error('Failed to log analytics event:', err);
        }

        // Update analytics for both parties
        await recomputeUserMetrics(proposal.freelancerId);
        await recomputeUserMetrics(req.user.id);

        res.json(updatedProposal);
    } catch (error) {
        next(error);
    }
};

// Get single proposal by ID
export const getProposalById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const proposal = await prisma.proposal.findUnique({
            where: { id: req.params.id },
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
                freelancer: {
                    select: {
                        id: true,
                        email: true,
                        profile: true,
                    },
                },
            },
        });

        if (!proposal) throw new AppError('Proposal not found', 404);

        // Verify access
        const canView =
            proposal.project.clientId === req.user.id ||
            proposal.freelancerId === req.user.id;

        if (!canView) {
            throw new AppError('Not authorized to view this proposal', 403);
        }

        res.json(proposal);
    } catch (error) {
        next(error);
    }
};
