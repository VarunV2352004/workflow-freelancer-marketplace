import prisma from '../src/config/db';

describe('Milestone System - Database Operations', () => {
    let clientId: string;
    let freelancerId: string;
    let projectId: string;
    let milestoneId: string;

    beforeAll(async () => {
        // Create test users
        const client = await prisma.user.create({
            data: {
                email: `mile-client-${Date.now()}@test.com`,
                password: 'hashed',
                role: 'CLIENT',
                profile: {
                    create: { firstName: 'Test', lastName: 'Client' },
                },
            },
        });
        clientId = client.id;

        const freelancer = await prisma.user.create({
            data: {
                email: `mile-freelancer-${Date.now()}@test.com`,
                password: 'hashed',
                role: 'FREELANCER',
                profile: {
                    create: { firstName: 'Test', lastName: 'Freelancer' },
                },
            },
        });
        freelancerId = freelancer.id;

        // Create project
        const project = await prisma.project.create({
            data: {
                title: 'Test Project',
                description: 'Test',
                budget: 1000,
                clientId: clientId,
                assignedFreelancerId: freelancerId,
                status: 'IN_PROGRESS',
            },
        });
        projectId = project.id;
    });

    afterAll(async () => {
        await prisma.milestone.deleteMany({ where: { projectId } });
        await prisma.project.deleteMany({ where: { id: projectId } });
        await prisma.user.deleteMany({ where: { id: { in: [clientId, freelancerId] } } });
        await prisma.$disconnect();
    });

    describe('Milestone CRUD Operations', () => {
        it('should create a milestone', async () => {
            const milestone = await prisma.milestone.create({
                data: {
                    projectId: projectId,
                    title: 'Phase 1',
                    description: 'Initial development',
                    amount: 500,
                    dueDate: new Date(Date.now() + 86400000),
                    status: 'PENDING',
                },
            });

            expect(milestone).toBeDefined();
            expect(milestone.title).toBe('Phase 1');
            expect(milestone.amount).toBe(500);
            expect(milestone.status).toBe('PENDING');

            milestoneId = milestone.id;
        });

        it('should retrieve milestones by project', async () => {
            const milestones = await prisma.milestone.findMany({
                where: { projectId: projectId },
            });

            expect(milestones.length).toBeGreaterThan(0);
            expect(milestones[0].projectId).toBe(projectId);
        });

        it('should update milestone status', async () => {
            const updated = await prisma.milestone.update({
                where: { id: milestoneId },
                data: { status: 'FUNDED' },
            });

            expect(updated.status).toBe('FUNDED');
        });
    });

    describe('Milestone Status Transitions', () => {
        it('should transition from PENDING to FUNDED', async () => {
            const milestone = await prisma.milestone.create({
                data: {
                    projectId: projectId,
                    title: 'Phase 2',
                    amount: 300,
                    status: 'PENDING',
                },
            });

            const funded = await prisma.milestone.update({
                where: { id: milestone.id },
                data: { status: 'FUNDED' },
            });

            expect(funded.status).toBe('FUNDED');
        });

        it('should transition from FUNDED to DELIVERED', async () => {
            const milestone = await prisma.milestone.create({
                data: {
                    projectId: projectId,
                    title: 'Phase 3',
                    amount: 200,
                    status: 'FUNDED',
                },
            });

            const delivered = await prisma.milestone.update({
                where: { id: milestone.id },
                data: {
                    status: 'DELIVERED',
                    deliverables: 'Completed work',
                },
            });

            expect(delivered.status).toBe('DELIVERED');
            expect(delivered.deliverables).toBe('Completed work');
        });

        it('should transition from DELIVERED to APPROVED', async () => {
            const milestone = await prisma.milestone.create({
                data: {
                    projectId: projectId,
                    title: 'Phase 4',
                    amount: 100,
                    status: 'DELIVERED',
                },
            });

            const approved = await prisma.milestone.update({
                where: { id: milestone.id },
                data: { status: 'APPROVED' },
            });

            expect(approved.status).toBe('APPROVED');
        });
    });

    describe('Milestone Business Logic', () => {
        it('should calculate total milestone amount for project', async () => {
            const milestones = await prisma.milestone.findMany({
                where: { projectId: projectId },
            });

            const total = milestones.reduce((sum, m) => sum + Number(m.amount), 0);

            expect(total).toBeGreaterThan(0);
        });

        it('should count milestones by status', async () => {
            const pending = await prisma.milestone.count({
                where: { projectId: projectId, status: 'PENDING' },
            });

            const funded = await prisma.milestone.count({
                where: { projectId: projectId, status: 'FUNDED' },
            });

            expect(pending + funded).toBeGreaterThan(0);
        });

        it('should get milestones due soon', async () => {
            const tomorrow = new Date(Date.now() + 86400000);

            const dueSoon = await prisma.milestone.findMany({
                where: {
                    projectId: projectId,
                    dueDate: {
                        lte: tomorrow,
                    },
                    status: {
                        in: ['PENDING', 'FUNDED'],
                    },
                },
            });

            expect(Array.isArray(dueSoon)).toBe(true);
        });
    });
});
