import { recomputeUserMetrics } from '../src/utils/analyticsUtils';
import prisma from '../src/config/db';
import { Role, TransactionType } from '@prisma/client';

// Mock prisma
jest.mock('../src/config/db', () => ({
    __esModule: true,
    default: {
        user: {
            findUnique: jest.fn(),
        },
        transaction: {
            findMany: jest.fn(),
        },
        project: {
            count: jest.fn(),
        },
        review: {
            findMany: jest.fn(),
        },
        userMetrics: {
            upsert: jest.fn(),
        },
    },
}));

// Mock io
jest.mock('../src/app', () => ({
    io: {
        emit: jest.fn(),
    },
}));

describe('Analytics Utils', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('recomputeUserMetrics', () => {
        it('should calculate freelancer metrics correctly', async () => {
            const userId = 'freelancer-123';

            // Mock user
            (prisma.user.findUnique as jest.Mock).mockResolvedValue({
                id: userId,
                role: Role.FREELANCER,
            });

            // Mock transactions
            (prisma.transaction.findMany as jest.Mock).mockResolvedValue([
                { amount: 100 },
                { amount: 200 },
            ]);

            // Mock projects count
            (prisma.project.count as jest.Mock).mockResolvedValue(5);

            // Mock reviews
            (prisma.review.findMany as jest.Mock).mockResolvedValue([
                { rating: 5 },
                { rating: 4 },
            ]);

            await recomputeUserMetrics(userId);

            // Verify upsert call
            expect(prisma.userMetrics.upsert).toHaveBeenCalledWith({
                where: { userId },
                create: {
                    userId,
                    totalEarnings: 300,
                    completedProjects: 5,
                    avgRating: 4.5,
                    successScore: 90,
                },
                update: {
                    totalEarnings: 300,
                    completedProjects: 5,
                    avgRating: 4.5,
                    successScore: 90,
                },
            });
        });

        it('should calculate client metrics correctly', async () => {
            const userId = 'client-123';

            // Mock user
            (prisma.user.findUnique as jest.Mock).mockResolvedValue({
                id: userId,
                role: Role.CLIENT,
            });

            // Mock transactions (including ESCROW_FUND)
            (prisma.transaction.findMany as jest.Mock).mockResolvedValue([
                { amount: 500 },
                { amount: 500 },
            ]);

            // Mock projects posted
            (prisma.project.count as jest.Mock)
                .mockResolvedValueOnce(10) // projectsPosted
                .mockResolvedValueOnce(8); // hiresCount

            await recomputeUserMetrics(userId);

            // Verify upsert call
            expect(prisma.userMetrics.upsert).toHaveBeenCalledWith({
                where: { userId },
                create: {
                    userId,
                    totalSpend: 1000,
                    projectsPosted: 10,
                    hiresCount: 8,
                },
                update: {
                    totalSpend: 1000,
                    projectsPosted: 10,
                    hiresCount: 8,
                },
            });
        });
    });
});
