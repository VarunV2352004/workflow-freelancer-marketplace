import prisma from '../src/config/db';

describe('DB Connection Test', () => {
    it('should connect to db', async () => {
        const count = await prisma.user.count();
        console.log('User count:', count);
        expect(count).toBeGreaterThanOrEqual(0);
    });

    afterAll(async () => {
        await prisma.$disconnect();
    });
});
