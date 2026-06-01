
import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';
import { recomputeUserMetrics } from '../utils/analyticsUtils';

const reviewSchema = z.object({
    projectId: z.string().uuid(),
    rating: z.number().min(1).max(5),
    comment: z.string().optional(),
});

export const createReview = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        // Validate input with detailed error messages
        const validationResult = reviewSchema.safeParse(req.body);
        if (!validationResult.success) {
            const errors = (validationResult.error as any).errors.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', ');
            throw new AppError(`Validation failed: ${errors}`, 400);
        }

        const { projectId, rating, comment } = validationResult.data;

        // Fetch project with detailed logging
        const project = await prisma.project.findUnique({
            where: { id: projectId },
            include: {
                assignedFreelancer: {
                    select: {
                        id: true,
                        profile: {
                            select: {
                                firstName: true,
                                lastName: true
                            }
                        }
                    }
                }
            },
        });

        if (!project) {
            console.error(`Review creation failed: Project ${projectId} not found`);
            throw new AppError('Project not found. Please verify the project ID.', 404);
        }

        if (project.clientId !== req.user.id) {
            console.error(`Review creation failed: User ${req.user.id} is not the client of project ${projectId}`);
            throw new AppError('Only the client who posted this project can leave a review', 403);
        }

        if (project.status !== 'COMPLETED') {
            console.error(`Review creation failed: Project ${projectId} status is ${project.status}, not COMPLETED`);
            throw new AppError(`Cannot review a project that is not completed. Current status: ${project.status}`, 400);
        }

        if (!project.assignedFreelancerId) {
            console.error(`Review creation failed: Project ${projectId} has no assigned freelancer`);
            throw new AppError('Cannot review a project with no assigned freelancer', 400);
        }

        // Check for existing review
        const existingReview = await prisma.review.findUnique({
            where: { projectId },
        });

        if (existingReview) {
            console.error(`Review creation failed: Review already exists for project ${projectId}`);
            throw new AppError('You have already submitted a review for this project', 400);
        }

        // Create review
        const review = await prisma.review.create({
            data: {
                projectId,
                reviewerId: req.user.id,
                revieweeId: project.assignedFreelancerId,
                rating,
                comment: comment || null,
            },
            include: {
                reviewer: {
                    select: {
                        profile: {
                            select: {
                                firstName: true,
                                lastName: true
                            }
                        }
                    }
                },
                reviewee: {
                    select: {
                        profile: {
                            select: {
                                firstName: true,
                                lastName: true
                            }
                        }
                    }
                }
            }
        });

        // Update freelancer metrics
        await recomputeUserMetrics(project.assignedFreelancerId);

        console.log(`Review created successfully: ${review.id} for project ${projectId}`);
        res.status(201).json({
            success: true,
            message: 'Review submitted successfully',
            review
        });
    } catch (error) {
        console.error('Review creation error:', error);
        next(error);
    }
};

export const getReviews = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { userId } = req.params;

        const reviews = await prisma.review.findMany({
            where: { revieweeId: userId },
            include: {
                reviewer: {
                    select: {
                        id: true,
                        profile: {
                            select: {
                                firstName: true,
                                lastName: true,
                                companyName: true,
                                avatarUrl: true,
                            },
                        },
                    },
                },
                project: {
                    select: {
                        title: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json(reviews);
    } catch (error) {
        next(error);
    }
};
