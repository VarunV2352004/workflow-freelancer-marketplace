import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';
import { io } from '../app';

const createNegotiationSchema = z.object({
    proposalId: z.string().uuid(),
    amount: z.number().positive(),
    message: z.string().optional(),
});

const respondSchema = z.object({
    action: z.enum(['ACCEPT', 'REJECT']),
});

// Create a new negotiation (offer/counter-offer)
export const createNegotiation = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const payload = createNegotiationSchema.parse({
            ...req.body,
            amount: Math.round(Number(req.body.amount) * 100) / 100,
        });

        // Verify proposal exists
        const proposal = await prisma.proposal.findUnique({
            where: { id: payload.proposalId },
            include: { project: true, freelancer: true },
        });

        if (!proposal) throw new AppError('Proposal not found', 404);

        // Only client or freelancer involved can negotiate
        const isClient = proposal.project.clientId === req.user.id;
        const isFreelancer = proposal.freelancerId === req.user.id;

        if (!isClient && !isFreelancer) {
            throw new AppError('Not authorized to negotiate on this proposal', 403);
        }

        // Create negotiation
        const negotiation = await prisma.negotiation.create({
            data: {
                proposalId: payload.proposalId,
                proposerId: req.user.id,
                amount: payload.amount,
                message: payload.message,
                status: 'PENDING',
            },
            include: {
                proposer: {
                    select: {
                        id: true,
                        email: true,
                        profile: true,
                    },
                },
            },
        });

        // Notify the other party
        const recipientId = isClient ? proposal.freelancerId : proposal.project.clientId;
        await prisma.notification.create({
            data: {
                userId: recipientId,
                type: 'PROPOSAL',
                content: `New budget offer: $${payload.amount} for "${proposal.project.title}"`,
                link: `/proposals/${proposal.id}`,
            },
        });

        io.emit('notification', { userId: recipientId });
        io.emit('negotiation:update', { proposalId: payload.proposalId });

        res.status(201).json(negotiation);
    } catch (error) {
        next(error);
    }
};

// Respond to a negotiation (Accept/Reject)
export const respondToNegotiation = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const { action } = respondSchema.parse(req.body);
        const negotiationId = req.params.id;

        const negotiation = await prisma.negotiation.findUnique({
            where: { id: negotiationId },
            include: {
                proposal: {
                    include: {
                        project: true,
                        freelancer: true,
                    },
                },
            },
        });

        if (!negotiation) throw new AppError('Negotiation not found', 404);

        // Verify user is the recipient (not the proposer)
        const isClient = negotiation.proposal.project.clientId === req.user.id;
        const isFreelancer = negotiation.proposal.freelancerId === req.user.id;

        if (!isClient && !isFreelancer) {
            throw new AppError('Not authorized', 403);
        }

        if (negotiation.proposerId === req.user.id) {
            throw new AppError('Cannot respond to your own negotiation', 400);
        }

        // Update negotiation status
        const updatedNegotiation = await prisma.negotiation.update({
            where: { id: negotiationId },
            data: { status: action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED' },
        });

        // If accepted, update proposal amount, status, and project budget
        if (action === 'ACCEPT') {
            const proposal = await prisma.proposal.update({
                where: { id: negotiation.proposalId },
                data: {
                    bidAmount: negotiation.amount,
                    status: 'ACCEPTED'
                },
            });

            // Also update the project to assign the freelancer, update budget, and mark as in progress
            await prisma.project.update({
                where: { id: negotiation.proposal.projectId },
                data: {
                    assignedFreelancerId: proposal.freelancerId,
                    budget: negotiation.amount, // Update budget to negotiated amount
                    status: 'IN_PROGRESS'
                }
            });
        }

        // Notify proposer
        await prisma.notification.create({
            data: {
                userId: negotiation.proposerId,
                type: 'PROPOSAL',
                content: `Your offer of $${negotiation.amount} was ${action.toLowerCase()}ed`,
                link: `/proposals/${negotiation.proposalId}`,
            },
        });

        io.emit('notification', { userId: negotiation.proposerId });
        io.emit('negotiation:update', { proposalId: negotiation.proposalId });

        res.json(updatedNegotiation);
    } catch (error) {
        next(error);
    }
};

// Get negotiations for a proposal
export const getNegotiations = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const proposalId = req.params.proposalId;

        // Verify access
        const proposal = await prisma.proposal.findUnique({
            where: { id: proposalId },
            include: { project: true },
        });

        if (!proposal) throw new AppError('Proposal not found', 404);

        const canView =
            proposal.project.clientId === req.user.id ||
            proposal.freelancerId === req.user.id;

        if (!canView) {
            throw new AppError('Not authorized to view negotiations', 403);
        }

        const negotiations = await prisma.negotiation.findMany({
            where: { proposalId },
            include: {
                proposer: {
                    select: {
                        id: true,
                        email: true,
                        profile: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json(negotiations);
    } catch (error) {
        next(error);
    }
};
