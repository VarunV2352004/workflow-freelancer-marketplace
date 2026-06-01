// import request from 'supertest';
// import app from '../src/app';
import prisma from '../src/config/db';
import { Role } from '@prisma/client';

// Mock Socket.IO to prevent open handles
jest.mock('../src/app', () => ({
    io: {
        emit: jest.fn(),
    },
}));

describe('Analytics Integration Flow (DB Only)', () => {
    let clientId: string;
    let freelancerId: string;

    beforeAll(async () => {
        // Create Client
        const client = await prisma.user.create({
            data: {
                email: `client-${Date.now()}@test.com`,
                password: 'password123',
                role: Role.CLIENT,
                profile: {
                    create: { firstName: 'Test', lastName: 'Client' }
                }
            }
        });
        clientId = client.id;

        // Create Freelancer
        const freelancer = await prisma.user.create({
            data: {
                email: `freelancer-${Date.now()}@test.com`,
                password: 'password123',
                role: Role.FREELANCER,
                profile: {
                    create: { firstName: 'Test', lastName: 'Freelancer' }
                }
            }
        });
        freelancerId = freelancer.id;
    });

    afterAll(async () => {
        await prisma.user.deleteMany({ where: { id: { in: [clientId, freelancerId] } } });
        await prisma.$disconnect();
    });

    it('should update analytics when proposal is accepted (Direct DB)', async () => {
        // 1. Create Project
        const project = await prisma.project.create({
            data: {
                title: 'Analytics Test Project',
                description: 'Testing analytics updates',
                budget: 1000,
                deadline: new Date(Date.now() + 86400000),
                clientId: clientId,
                status: 'OPEN'
            }
        });

        // 2. Create Proposal
        const proposal = await prisma.proposal.create({
            data: {
                projectId: project.id,
                freelancerId: freelancerId,
                bidAmount: 1000,
                coverLetter: 'I can do this job perfectly.',
                status: 'PENDING'
            }
        });

        // 3. Simulate Proposal Acceptance (Call Controller Logic Manually or via Helper)
        // We will manually trigger the logic that the controller performs to verify the analytics utils

        // Update DB state
        await prisma.proposal.update({
            where: { id: proposal.id },
            data: { status: 'ACCEPTED' }
        });

        await prisma.project.update({
            where: { id: project.id },
            data: {
                status: 'IN_PROGRESS',
                assignedFreelancerId: freelancerId
            }
        });

        // Create Event
        await prisma.event.create({
            data: {
                type: 'PROPOSAL_ACCEPTED',
                userId: freelancerId,
                projectId: project.id,
                metadata: { amount: 1000 }
            }
        });

        // CALL RECOMPUTE DIRECTLY
        const { recomputeUserMetrics } = require('../src/utils/analyticsUtils');
        await recomputeUserMetrics(freelancerId);
        await recomputeUserMetrics(clientId);

        // 4. Verify Analytics
        const clientMetrics = await prisma.userMetrics.findUnique({
            where: { userId: clientId }
        });
        expect(clientMetrics?.hiresCount).toBe(1);

        const freelancerMetrics = await prisma.userMetrics.findUnique({
            where: { userId: freelancerId }
        });
        // Freelancer metrics might not change on acceptance depending on logic, but let's check
        // Our logic updates hiresCount for client. 
    });
});
