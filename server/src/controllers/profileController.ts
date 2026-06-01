import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';

const profileSchema = z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    bio: z.string().nullable().optional(),
    skills: z.array(z.string()).optional(),
    portfolio: z.array(z.string().url()).optional(),
    companyName: z.string().optional(),
    avatarUrl: z.string().url().nullable().optional(),
    hourlyRate: z.number().positive().nullable().optional(),
    location: z.string().optional(),
});

export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        const profile = await prisma.profile.findUnique({
            where: { userId: req.user.id },
        });
        res.json(profile);
    } catch (error) {
        next(error);
    }
};

export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const payload = profileSchema.parse({
            ...req.body,
            hourlyRate: req.body.hourlyRate ? Number(req.body.hourlyRate) : null,
        });

        const profile = await prisma.profile.upsert({
            where: { userId: req.user.id },
            update: payload,
            create: {
                userId: req.user.id,
                firstName: payload.firstName,
                lastName: payload.lastName,
                bio: payload.bio || undefined,
                skills: payload.skills || [],
                portfolio: payload.portfolio || [],
                companyName: payload.companyName,
                avatarUrl: payload.avatarUrl || undefined,
                hourlyRate: payload.hourlyRate || undefined,
                location: payload.location,
            },
        });

        res.json(profile);
    } catch (error) {
        next(error);
    }
};


export const getFreelancerProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.params.id },
            include: {
                profile: true,
                projects: {
                    where: { status: 'COMPLETED' },
                    select: {
                        id: true,
                        title: true,
                        description: true,
                        createdAt: true,
                    }
                }
            }
        });

        if (!user) throw new AppError('User not found', 404);

        // Allow viewing client profiles too, but maybe limit data? For now, just return profile.
        // if (user.role !== 'FREELANCER') throw new AppError('User is not a freelancer', 400);

        res.json({
            id: user.id,
            email: user.email,
            role: user.role,
            ...user.profile,
            completedProjects: user.projects
        });
    } catch (error) {
        next(error);
    }
};

