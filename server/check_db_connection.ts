import prisma from './src/config/db';

async function check() {
    try {
        await prisma.$connect();
        console.log('Connected to DB');
        const count = await prisma.user.count();
        console.log('User count:', count);
    } catch (e) {
        console.error('Connection failed:', e);
    } finally {
        await prisma.$disconnect();
    }
}

check();
