import { PrismaClient, Role, ProjectStatus, ProposalStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    // Clean up existing data
    await prisma.transaction.deleteMany();
    await prisma.message.deleteMany();
    await prisma.proposal.deleteMany();
    await prisma.project.deleteMany();
    await prisma.profile.deleteMany();
    await prisma.user.deleteMany();

    console.log('Cleaned up database');

    // Create Users
    const password = await bcrypt.hash('password123', 10);

    const clientUser = await prisma.user.create({
        data: {
            email: 'client@example.com',
            password,
            role: Role.CLIENT,
            profile: {
                create: {
                    firstName: 'John',
                    lastName: 'Doe',
                    bio: 'I am a client looking for great developers.',
                    skills: ['Project Management', 'Product Owner']
                }
            }
        }
    });

    const freelancerUser = await prisma.user.create({
        data: {
            email: 'freelancer@example.com',
            password,
            role: Role.FREELANCER,
            profile: {
                create: {
                    firstName: 'Jane',
                    lastName: 'Smith',
                    bio: 'Full stack developer with 5 years of experience.',
                    skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL']
                }
            }
        }
    });

    const adminUser = await prisma.user.create({
        data: {
            email: 'admin@example.com',
            password,
            role: Role.ADMIN,
            profile: {
                create: {
                    firstName: 'Admin',
                    lastName: 'User',
                    bio: 'System Administrator',
                    skills: ['Administration']
                }
            }
        }
    });

    console.log('Created users');

    // Create Project
    const project = await prisma.project.create({
        data: {
            title: 'E-commerce Website',
            description: 'Need a full stack developer to build an e-commerce site using React and Node.js.',
            budget: 5000,
            deadline: new Date('2023-12-31'),
            clientId: clientUser.id,
            status: ProjectStatus.OPEN,
            skillsRequired: ['React', 'Node.js', 'PostgreSQL']
        }
    });

    console.log('Created project');

    // Create Proposal
    await prisma.proposal.create({
        data: {
            projectId: project.id,
            freelancerId: freelancerUser.id,
            bidAmount: 4500,
            coverLetter: 'I have built similar projects before. Check my portfolio.',
            status: ProposalStatus.PENDING
        }
    });

    console.log('Created proposal');

    // Create Message
    await prisma.message.create({
        data: {
            projectId: project.id,
            senderId: clientUser.id,
            content: 'Hi, thanks for your proposal. Can you start next week?'
        }
    });

    console.log('Created message');

    console.log('Seeding completed');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
