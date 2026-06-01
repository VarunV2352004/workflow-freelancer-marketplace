
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function unlock() {
    try {
        await prisma.$connect();
        console.log('Connected to database');
        const res = await prisma.$executeRawUnsafe('SELECT pg_advisory_unlock_all();');
        console.log('Unlock result:', res);
    } catch (err) {
        console.error('Error unlocking:', err);
    } finally {
        await prisma.$disconnect();
    }
}

unlock();
