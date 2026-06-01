import prisma from '../src/config/db';

describe('Negotiation System - Database Operations', () => {
    let clientId: string;
    let freelancerId: string;
    let projectId: string;
    let proposalId: string;

    beforeAll(async () => {
        // Create test users
        const client = await prisma.user.create({
            data: {
                email: `neg-client-${Date.now()}@test.com`,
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
                email: `neg-freelancer-${Date.now()}@test.com`,
                password: 'hashed',
                role: 'FREELANCER',
                profile: {
                    create: { firstName: 'Test', lastName: 'Freelancer' },
                },
            },
        });
        freelancerId = freelancer.id;

        // Create project and proposal
        const project = await prisma.project.create({
            data: {
                title: 'Test Project',
                description: 'Test',
                budget: 1000,
                clientId: clientId,
                status: 'OPEN',
            },
        });
        projectId = project.id;

        const proposal = await prisma.proposal.create({
            data: {
                projectId: projectId,
                freelancerId: freelancerId,
                bidAmount: 900,
                coverLetter: 'Test',
                status: 'PENDING',
            },
        });
        proposalId = proposal.id;
    });

    afterAll(async () => {
        await prisma.negotiation.deleteMany({ where: { proposalId } });
        await prisma.proposal.deleteMany({ where: { id: proposalId } });
        await prisma.project.deleteMany({ where: { id: projectId } });
        await prisma.user.deleteMany({ where: { id: { in: [clientId, freelancerId] } } });
        await prisma.$disconnect();
    });

    describe('Negotiation CRUD Operations', () => {
        let negotiationId: string;

        it('should create a negotiation', async () => {
            const negotiation = await prisma.negotiation.create({
                data: {
                    proposalId: proposalId,
                    proposerId: clientId,
                    amount: 850,
                    message: 'Can you do it for $850?',
                    status: 'PENDING',
                },
            });

            expect(negotiation).toBeDefined();
            expect(negotiation.amount).toBe(850);
            expect(negotiation.status).toBe('PENDING');

            negotiationId = negotiation.id;
        });

        it('should retrieve negotiations by proposal', async () => {
            const negotiations = await prisma.negotiation.findMany({
                where: { proposalId: proposalId },
                orderBy: { createdAt: 'desc' },
            });

            expect(negotiations.length).toBeGreaterThan(0);
            expect(negotiations[0].proposalId).toBe(proposalId);
        });

        it('should update negotiation status', async () => {
            const updated = await prisma.negotiation.update({
                where: { id: negotiationId },
                data: { status: 'ACCEPTED' },
            });

            expect(updated.status).toBe('ACCEPTED');
        });

        it('should create counter-offer', async () => {
            const counterOffer = await prisma.negotiation.create({
                data: {
                    proposalId: proposalId,
                    proposerId: freelancerId,
                    amount: 875,
                    message: 'How about $875?',
                    status: 'PENDING',
                },
            });

            expect(counterOffer.amount).toBe(875);
            expect(counterOffer.proposerId).toBe(freelancerId);
        });

        it('should get negotiation history in order', async () => {
            const history = await prisma.negotiation.findMany({
                where: { proposalId: proposalId },
                orderBy: { createdAt: 'desc' },
                include: {
                    proposer: {
                        select: {
                            id: true,
                            email: true,
                            profile: true,
                        },
                    },
                },
            });

            expect(history.length).toBeGreaterThanOrEqual(2);
            expect(history[0].createdAt.getTime()).toBeGreaterThanOrEqual(
                history[1].createdAt.getTime()
            );
        });
    });

    describe('Negotiation Business Logic', () => {
        it('should update proposal amount when negotiation accepted', async () => {
            const negotiation = await prisma.negotiation.create({
                data: {
                    proposalId: proposalId,
                    proposerId: clientId,
                    amount: 880,
                    status: 'PENDING',
                },
            });

            // Simulate acceptance
            await prisma.negotiation.update({
                where: { id: negotiation.id },
                data: { status: 'ACCEPTED' },
            });

            await prisma.proposal.update({
                where: { id: proposalId },
                data: { bidAmount: 880 },
            });

            const updatedProposal = await prisma.proposal.findUnique({
                where: { id: proposalId },
            });

            expect(updatedProposal?.bidAmount).toBe(880);
        });

        it('should track negotiation status transitions', async () => {
            const statuses = ['PENDING', 'ACCEPTED', 'REJECTED', 'COUNTERED'];

            for (const status of statuses) {
                const neg = await prisma.negotiation.create({
                    data: {
                        proposalId: proposalId,
                        proposerId: clientId,
                        amount: 900,
                        status: status as any,
                    },
                });

                expect(neg.status).toBe(status);
            }
        });
    });
});
