import { Request, Response, NextFunction } from 'express';
import { TransactionType, Role } from '@prisma/client';
import prisma from '../config/db';
import { AppError } from '../utils/AppError';

export const getFreelancerStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user || req.user.role !== Role.FREELANCER) {
            throw new AppError('Unauthorized: Only freelancers can access these stats', 403);
        }

        const userId = req.user.id;

        // 1. Total Earnings (sum of budgets of completed assigned projects)
        const completedProjects = await prisma.project.findMany({
            where: {
                assignedFreelancerId: userId,
                status: 'COMPLETED',
            },
            include: {
                client: {
                    include: { profile: true },
                },
            },
            orderBy: { updatedAt: 'desc' },
        });

        const totalEarnings = completedProjects.reduce((sum, p) => sum + Number(p.budget), 0);
        const completedProjectsCount = completedProjects.length;

        // 2. Active Projects Count
        const activeProjectsCount = await prisma.project.count({
            where: {
                assignedFreelancerId: userId,
                status: 'IN_PROGRESS',
            },
        });

        // 3. Monthly Earnings (last 6 months)
        const monthlyEarnings: Record<string, number> = {};
        const now = new Date();
        for (let i = 0; i < 6; i++) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = d.toLocaleString('default', { month: 'short', year: 'numeric' });
            monthlyEarnings[key] = 0;
        }

        completedProjects.forEach((p) => {
            const d = new Date(p.updatedAt);
            const key = d.toLocaleString('default', { month: 'short', year: 'numeric' });
            if (monthlyEarnings[key] !== undefined) {
                monthlyEarnings[key] += Number(p.budget);
            }
        });

        const graphData = Object.entries(monthlyEarnings)
            .map(([name, value]) => ({ name, value }))
            .reverse();

        // 4. Recent Proposals
        const recentProposals = await prisma.proposal.findMany({
            where: { freelancerId: userId },
            include: {
                project: {
                    select: { title: true, status: true }
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 5
        });

        // 5. Top Clients
        const clientStats = new Map<string, { name: string; total: number; count: number }>();

        completedProjects.forEach((project) => {
            const clientName =
                project.client.profile?.companyName ||
                project.client.profile?.firstName ||
                project.client.email;
            const clientId = project.client.id;

            const projectRevenue = Number(project.budget);

            if (projectRevenue > 0) {
                const existing = clientStats.get(clientId) || {
                    name: clientName,
                    total: 0,
                    count: 0,
                };
                existing.total += projectRevenue;
                existing.count += 1;
                clientStats.set(clientId, existing);
            }
        });

        const topClients = Array.from(clientStats.values())
            .sort((a, b) => b.total - a.total)
            .slice(0, 5);

        // 6. Earnings by Project
        const earningsByProject = completedProjects
            .map((p) => ({
                id: p.id,
                title: p.title,
                total: Number(p.budget),
            }))
            .sort((a, b) => b.total - a.total)
            .slice(0, 5);

        // 7. Success Score & Reviews
        const reviews = await prisma.review.findMany({
            where: { revieweeId: userId },
        });

        const totalReviews = reviews.length;
        const averageRating = totalReviews > 0
            ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
            : 0;

        // Success Score: (Average Rating / 5) * 100
        const successScore = totalReviews > 0 ? Math.round((averageRating / 5) * 100) : 0;

        res.json({
            totalEarnings, // Renamed from totalRevenue
            activeProjectsCount, // Added
            completedProjectsCount, // Added
            recentProposals, // Added
            graphData,
            topClients,
            earningsByProject,
            successScore,
            averageRating,
            totalReviews,
        });
    } catch (error) {
        next(error);
    }
};

export const getClientStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user || req.user.role !== Role.CLIENT) {
            throw new AppError('Unauthorized: Only clients can access these stats', 403);
        }

        const userId = req.user.id;

        // 1. Total Spent (sum of budgets of completed projects)
        // For demo purposes, we use project budgets instead of actual transactions
        const completedProjects = await prisma.project.findMany({
            where: {
                clientId: userId,
                status: 'COMPLETED',
            },
            orderBy: { updatedAt: 'desc' },
        });

        const totalSpent = completedProjects.reduce((sum, p) => sum + Number(p.budget), 0);

        // 2. Active Projects Count
        const activeProjectsCount = await prisma.project.count({
            where: {
                clientId: userId,
                status: { in: ['OPEN', 'IN_PROGRESS'] },
            },
        });

        // 3. Monthly Spending (last 6 months)
        const monthlySpending: Record<string, number> = {};
        const now = new Date();
        for (let i = 0; i < 6; i++) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = d.toLocaleString('default', { month: 'short', year: 'numeric' });
            monthlySpending[key] = 0;
        }

        completedProjects.forEach((p) => {
            const d = new Date(p.updatedAt); // Use completion time
            const key = d.toLocaleString('default', { month: 'short', year: 'numeric' });
            if (monthlySpending[key] !== undefined) {
                monthlySpending[key] += Number(p.budget);
            }
        });

        const graphData = Object.entries(monthlySpending)
            .map(([name, value]) => ({ name, value }))
            .reverse();

        // 4. Projects by Status
        const projects = await prisma.project.findMany({
            where: { clientId: userId },
            select: { status: true },
        });

        const projectStatusStats = projects.reduce((acc, curr) => {
            acc[curr.status] = (acc[curr.status] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        const projectStatusData = Object.entries(projectStatusStats).map(([name, value]) => ({
            name,
            value,
        }));

        res.json({
            totalSpent,
            activeProjectsCount,
            graphData,
            projectStatusData,
        });
    } catch (error) {
        next(error);
    }
};
