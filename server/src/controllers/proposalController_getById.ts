import { Request, Response, NextFunction } from 'express';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';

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
