
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    // Find the user "test 1 Client" - assuming email or name
    // Let's list users first to be sure
    const users = await prisma.user.findMany({
        where: {
            profile: {
                firstName: { contains: 'test', mode: 'insensitive' }
            }
        },
        include: { profile: true }
    });

    console.log("Found users:", users.map(u => ({ id: u.id, email: u.email, name: u.profile?.firstName + ' ' + u.profile?.lastName, role: u.role })));

    // Pick the first client or let's just pick one ID if we find it
    const targetUser = users.find(u => u.role === 'CLIENT');

    if (!targetUser) {
        console.log("No client found");
        return;
    }

    console.log(`Checking unread for user: ${targetUser.email} (${targetUser.id})`);

    const count = await prisma.message.count({
        where: {
            OR: [
                { recipientId: targetUser.id },
                {
                    recipientId: null,
                    senderId: { not: targetUser.id }
                }
            ],
            isRead: false,
        },
    });

    console.log(`Global Unread Count: ${count}`);

    const messages = await prisma.message.findMany({
        where: {
            OR: [
                { recipientId: targetUser.id },
                {
                    recipientId: null,
                    senderId: { not: targetUser.id }
                }
            ],
            isRead: false,
        },
        include: {
            project: {
                select: { id: true, title: true, clientId: true, assignedFreelancerId: true }
            }
        },
        take: 20
    });

    console.log("Messages contributing to count:");
    messages.forEach(m => {
        const isMyProject = m.project.clientId === targetUser.id || m.project.assignedFreelancerId === targetUser.id;
        console.log(`- MsgID: ${m.id}, Project: ${m.project.title} (${m.projectId}), Recipient: ${m.recipientId}, IsMyProject: ${isMyProject}`);
    });
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
