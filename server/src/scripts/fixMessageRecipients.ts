import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixMessageRecipients() {
    console.log('Starting to fix message recipients...');

    // Get all messages that might have incorrect recipientId
    const messages = await prisma.message.findMany({
        include: {
            project: {
                select: {
                    clientId: true,
                    assignedFreelancerId: true,
                }
            }
        }
    });

    let updated = 0;
    let skipped = 0;

    for (const message of messages) {
        const project = message.project;
        if (!project) continue;
        let correctRecipientId: string | null = null;

        // Determine the correct recipient based on who sent the message
        if (message.senderId === project.clientId) {
            // Client sent the message, recipient should be the freelancer
            correctRecipientId = project.assignedFreelancerId;
        } else if (message.senderId === project.assignedFreelancerId) {
            // Freelancer sent the message, recipient should be the client
            correctRecipientId = project.clientId;
        } else {
            // Message from someone else (maybe a proposal freelancer), recipient is client
            correctRecipientId = project.clientId;
        }

        // Update if recipientId is different
        if (correctRecipientId && message.recipientId !== correctRecipientId) {
            await prisma.message.update({
                where: { id: message.id },
                data: { recipientId: correctRecipientId }
            });
            updated++;
            console.log(`Updated message ${message.id}: recipient ${message.recipientId} -> ${correctRecipientId}`);
        } else {
            skipped++;
        }
    }

    console.log(`\nCompleted!`);
    console.log(`Updated: ${updated} messages`);
    console.log(`Skipped: ${skipped} messages (already correct or no recipient)`);
}

fixMessageRecipients()
    .catch((e) => {
        console.error('Error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
