import { Request, Response, NextFunction } from 'express';
import prisma from '../config/db';

export const searchGlobal = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { q } = req.query;

        if (!q || typeof q !== 'string') {
            return res.json({ projects: [], freelancers: [] });
        }

        const query = q.toLowerCase();

        // Search Projects
        const projects = await prisma.project.findMany({
            where: {
                OR: [
                    { title: { contains: query, mode: 'insensitive' } },
                    { description: { contains: query, mode: 'insensitive' } },
                    { skillsRequired: { hasSome: [query] } },
                ],
                status: 'OPEN',
            },
            take: 10,
            include: {
                client: {
                    include: { profile: true },
                },
            },
        });

        // Search Freelancers
        const freelancers = await prisma.user.findMany({
            where: {
                role: 'FREELANCER',
                profile: {
                    OR: [
                        { firstName: { contains: query, mode: 'insensitive' } },
                        { lastName: { contains: query, mode: 'insensitive' } },
                        { bio: { contains: query, mode: 'insensitive' } },
                        { skills: { hasSome: [query] } },
                    ],
                },
            },
            take: 10,
            include: {
                profile: true,
            },
        });

        res.json({ projects, freelancers });
    } catch (error) {
        next(error);
    }
};
