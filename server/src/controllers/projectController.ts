import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { io } from '../app';
import { cache, createCacheKey } from '../lib/cache';
import { AppError } from '../utils/AppError';
import { recomputeUserMetrics } from '../utils/analyticsUtils';

const projectInclude = {
    client: {
        select: {
            id: true,
            email: true,
            profile: true,
        },
    },
    assignedFreelancer: {
        select: {
            id: true,
            email: true,
            profile: true,
        },
    },
    proposals: {
        include: {
            freelancer: {
                select: {
                    id: true,
                    email: true,
                    profile: true,
                },
            },
        },
    },
    milestones: true,
    files: true,
};

const projectSchema = z.object({
    title: z.string().min(3),
    description: z.string().min(10),
    budget: z.number().positive(),
    deadline: z.string().datetime().optional(),
    tags: z.array(z.string()).default([]),
    skillsRequired: z.array(z.string()).default([]),
    attachments: z.array(z.string()).default([]),
    milestones: z
        .array(
            z.object({
                title: z.string().min(3),
                description: z.string().min(5),
                amount: z.number().positive(),
                dueDate: z.string().datetime().optional(),
            })
        )
        .optional(),
});

export const createProject = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const payload = projectSchema.parse({
            ...req.body,
            budget: Number(req.body.budget),
            milestones: req.body.milestones,
        });

        const project = await prisma.project.create({
            data: {
                title: payload.title,
                description: payload.description,
                budget: payload.budget,
                deadline: payload.deadline ? new Date(payload.deadline) : undefined,
                tags: payload.tags,
                skillsRequired: payload.skillsRequired,
                attachments: payload.attachments,
                clientId: req.user.id,
                milestones: payload.milestones
                    ? {
                        create: payload.milestones.map((item) => ({
                            title: item.title,
                            description: item.description,
                            amount: item.amount,
                            dueDate: item.dueDate ? new Date(item.dueDate) : undefined,
                        })),
                    }
                    : undefined,
            },
            include: projectInclude,
        });

        // Link uploaded files to the project
        if (payload.attachments && payload.attachments.length > 0) {
            await prisma.file.updateMany({
                where: {
                    url: { in: payload.attachments },
                    ownerId: req.user.id
                },
                data: {
                    projectId: project.id
                }
            });
        }

        await cache.del('projects:*');

        res.status(201).json(project);
    } catch (error) {
        next(error);
    }
};

export const getProjects = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { status, search, minBudget, maxBudget, skills } = req.query;
        const cacheKey = createCacheKey([
            'projects',
            status?.toString() || 'OPEN',
            search?.toString() || 'all',
            minBudget?.toString() || '0',
            maxBudget?.toString() || 'max',
            skills?.toString() || 'all'
        ]);

        const cached = await cache.get(cacheKey);
        if (cached) {
            return res.json(cached);
        }

        const where: any = {};

        // Default to OPEN status if not specified to hide completed/cancelled
        if (status) {
            where.status = status;
        } else {
            where.status = 'OPEN';
        }

        if (minBudget || maxBudget) {
            where.budget = {};
            if (minBudget) where.budget.gte = Number(minBudget);
            if (maxBudget) where.budget.lte = Number(maxBudget);
        }

        if (skills) {
            const skillsList = skills.toString().split(',').map(s => s.trim());
            if (skillsList.length > 0) {
                where.skillsRequired = {
                    hasSome: skillsList
                };
            }
        }

        if (search) {
            where.OR = [
                { title: { contains: search.toString(), mode: 'insensitive' } },
                { description: { contains: search.toString(), mode: 'insensitive' } },
                { tags: { has: search.toString() } },
            ];
        }

        const projects = await prisma.project.findMany({
            where,
            include: projectInclude,
            orderBy: { createdAt: 'desc' },
        });

        await cache.set(cacheKey, projects, 60);

        res.json(projects);
    } catch (error) {
        next(error);
    }
};

export const getMyProjects = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const projects = await prisma.project.findMany({
            where: {
                OR: [
                    { clientId: req.user.id },
                    { assignedFreelancerId: req.user.id },
                    { proposals: { some: { freelancerId: req.user.id } } }
                ]
            },
            include: {
                ...projectInclude,
                messages: {
                    where: {
                        OR: [
                            { recipientId: req.user.id },
                            {
                                recipientId: null,
                                senderId: { not: req.user.id }
                            }
                        ],
                        isRead: false
                    },
                    select: { id: true }
                }
            },
            orderBy: { createdAt: 'desc' },
        });

        const projectsWithUnread = projects.map(project => ({
            ...project,
            unreadCount: project.messages.length,
            messages: undefined // Remove the messages array to keep response clean
        }));

        res.json(projectsWithUnread);
    } catch (error) {
        next(error);
    }
};

export const getProjectById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const project = await prisma.project.findUnique({
            where: { id: req.params.id },
            include: {
                ...projectInclude,
                messages: {
                    orderBy: { createdAt: 'asc' },
                },
                transactions: true,
            },
        });

        if (!project) {
            throw new AppError('Project not found', 404);
        }

        res.json(project);
    } catch (error) {
        next(error);
    }
};

export const updateProjectStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const { id } = req.params;
        const { status } = req.body;

        const project = await prisma.project.findUnique({
            where: { id },
        });

        if (!project) throw new AppError('Project not found', 404);

        // Allow Client (Owner) or Assigned Freelancer to update status
        if (project.clientId !== req.user.id && project.assignedFreelancerId !== req.user.id) {
            throw new AppError('Not authorized to update project status', 403);
        }

        const updatedProject = await prisma.project.update({
            where: { id },
            data: { status },
            include: projectInclude,
        });

        // Update metrics if project is completed
        if (status === 'COMPLETED') {
            if (project.assignedFreelancerId) {
                await recomputeUserMetrics(project.assignedFreelancerId);
            }
            await recomputeUserMetrics(project.clientId);
        }

        // Notify the other party
        const recipientId =
            req.user.id === project.clientId
                ? project.assignedFreelancerId
                : project.clientId;

        if (recipientId) {
            await prisma.notification.create({
                data: {
                    userId: recipientId,
                    type: 'SYSTEM',
                    content: `Project "${project.title}" status updated to ${status}`,
                    link: `/projects/${id}`,
                },
            });

            io.emit('notification', { userId: recipientId });
        }

        await cache.del('projects:*');

        res.json(updatedProject);
    } catch (error) {
        next(error);
    }
};
