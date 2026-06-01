import prisma from '../config/db';
import { recomputeUserMetrics } from '../utils/analyticsUtils';

const backfillAnalytics = async () => {
    console.log('Starting analytics backfill...');
    try {
        const users = await prisma.user.findMany({
            select: { id: true, role: true }
        });

        console.log(`Found ${users.length} users to process.`);

        for (const user of users) {
            console.log(`Processing user ${user.id} (${user.role})...`);
            await recomputeUserMetrics(user.id);
        }

        console.log('Analytics backfill completed successfully.');
    } catch (error) {
        console.error('Backfill failed:', error);
    } finally {
        await prisma.$disconnect();
    }
};

// Execute if run directly
if (require.main === module) {
    backfillAnalytics();
}

export default backfillAnalytics;
