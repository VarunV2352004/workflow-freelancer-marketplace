
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const messages = await prisma.message.findMany({
        where: {
            recipientId: null
        },
        include: {
            sender: { select: { email: true } }
        },
        orderBy: { createdAt: 'desc' },
        take: 5
    });

    console.log("Messages with NULL recipient:");
    console.log(JSON.stringify(messages, null, 2));
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
