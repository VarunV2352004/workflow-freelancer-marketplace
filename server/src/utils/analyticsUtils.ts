import prisma from '../config/db';
import { Role, TransactionType } from '@prisma/client';
import { io } from '../app';

export const recomputeUserMetrics = async (userId: string) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { metrics: true }
        });

        if (!user) return;

        if (user.role === Role.FREELANCER) {
            // 1. Total Earnings - Calculate from completed projects' budgets
            // For demo purposes, we use project budgets instead of actual transactions
            const completedProjectsData = await prisma.project.findMany({
                where: {
                    assignedFreelancerId: userId,
                    status: 'COMPLETED',
                },
                select: {
                    budget: true,
                },
            });
            const totalEarnings = completedProjectsData.reduce((sum, project) => sum + Number(project.budget), 0);

            // 2. Completed Projects Count
            const completedProjects = completedProjectsData.length;

            // 3. Reviews & Success Score
            const reviews = await prisma.review.findMany({
                where: { revieweeId: userId },
            });

            const totalReviews = reviews.length;
            const avgRating = totalReviews > 0
                ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
                : 0;

            const successScore = totalReviews > 0 ? Math.round((avgRating / 5) * 100) : 0;

            // Update Metrics
            await prisma.userMetrics.upsert({
                where: { userId },
                create: {
                    userId,
                    totalEarnings,
                    completedProjects,
                    avgRating,
                    successScore,
                },
                update: {
                    totalEarnings,
                    completedProjects,
                    avgRating,
                    successScore,
                },
            });

        } else if (user.role === Role.CLIENT) {
            // 1. Total Spend - Calculate from completed projects' budgets
            // For demo purposes, we use project budgets instead of actual transactions
            const completedProjects = await prisma.project.findMany({
                where: {
                    clientId: userId,
                    status: 'COMPLETED',
                },
                select: {
                    budget: true,
                },
            });
            const totalSpend = completedProjects.reduce((sum, project) => sum + Number(project.budget), 0);

            // 2. Projects Posted
            const projectsPosted = await prisma.project.count({
                where: { clientId: userId },
            });

            // 3. Hires Count
            const hiresCount = await prisma.project.count({
                where: {
                    clientId: userId,
                    assignedFreelancerId: { not: null },
                },
            });

            // Update Metrics
            await prisma.userMetrics.upsert({
                where: { userId },
                create: {
                    userId,
                    totalSpend,
                    projectsPosted,
                    hiresCount,
                },
                update: {
                    totalSpend,
                    projectsPosted,
                    hiresCount,
                },
            });
        }

        // Emit socket event to notify user that analytics have been updated
        io.emit('analytics:update', { userId });
        console.log(`Analytics updated for user ${userId}`);

    } catch (error) {
        console.error(`Failed to recompute metrics for user ${userId}:`, error);
    }
};
