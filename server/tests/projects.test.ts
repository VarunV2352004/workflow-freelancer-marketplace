import request from 'supertest';
import { app } from '../src/app';
import prisma from '../src/config/db';
import jwt from 'jsonwebtoken';

describe('Core Features - Projects & Proposals', () => {
    let clientToken: string;
    let freelancerToken: string;
    let clientId: string;
    let freelancerId: string;
    let projectId: string;
    let proposalId: string;

    beforeAll(async () => {
        // Create test users
        const client = await prisma.user.create({
            data: {
                email: `client-${Date.now()}@test.com`,
                password: 'hashed',
                role: 'CLIENT',
                profile: {
                    create: { firstName: 'Test', lastName: 'Client' },
                },
            },
        });
        clientId = client.id;
        clientToken = jwt.sign({ id: clientId, role: 'CLIENT' }, process.env.JWT_SECRET as string);

        const freelancer = await prisma.user.create({
            data: {
                email: `freelancer-${Date.now()}@test.com`,
                password: 'hashed',
                role: 'FREELANCER',
                profile: {
                    create: { firstName: 'Test', lastName: 'Freelancer', skills: ['React', 'Node.js'] },
                },
            },
        });
        freelancerId = freelancer.id;
        freelancerToken = jwt.sign({ id: freelancerId, role: 'FREELANCER' }, process.env.JWT_SECRET as string);
    });

    afterAll(async () => {
        await prisma.user.deleteMany({ where: { id: { in: [clientId, freelancerId] } } });
        await prisma.$disconnect();
    });

    describe('5. Project Management', () => {
        it('should create a project as client', async () => {
            const response = await request(app)
                .post('/api/projects')
                .set('Authorization', `Bearer ${clientToken}`)
                .send({
                    title: 'Test Project',
                    description: 'Test Description',
                    budget: 1000,
                    deadline: new Date(Date.now() + 86400000).toISOString(),
                    skillsRequired: ['React', 'Node.js'],
                });

            expect(response.status).toBe(201);
            expect(response.body.title).toBe('Test Project');
            expect(response.body.status).toBe('OPEN');

            projectId = response.body.id;
        });

        it('should reject project creation by freelancer', async () => {
            const response = await request(app)
                .post('/api/projects')
                .set('Authorization', `Bearer ${freelancerToken}`)
                .send({
                    title: 'Invalid Project',
                    description: 'Should fail',
                    budget: 1000,
                });

            expect(response.status).toBe(403);
        });

        it('should get project by ID', async () => {
            const response = await request(app)
                .get(`/api/projects/${projectId}`)
                .set('Authorization', `Bearer ${clientToken}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(projectId);
        });

        it('should update project as owner', async () => {
            const response = await request(app)
                .put(`/api/projects/${projectId}`)
                .set('Authorization', `Bearer ${clientToken}`)
                .send({
                    title: 'Updated Project Title',
                });

            expect(response.status).toBe(200);
            expect(response.body.title).toBe('Updated Project Title');
        });

        it('should list client projects', async () => {
            const response = await request(app)
                .get('/api/projects/my')
                .set('Authorization', `Bearer ${clientToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBeGreaterThan(0);
        });
    });

    describe('6. Proposal System', () => {
        it('should submit proposal as freelancer', async () => {
            const response = await request(app)
                .post('/api/proposals')
                .set('Authorization', `Bearer ${freelancerToken}`)
                .send({
                    projectId: projectId,
                    bidAmount: 900,
                    coverLetter: 'I am interested in this project and have the required skills.',
                });

            expect(response.status).toBe(201);
            expect(response.body.bidAmount).toBe(900);
            expect(response.body.status).toBe('PENDING');

            proposalId = response.body.id;
        });

        it('should reject duplicate proposal', async () => {
            const response = await request(app)
                .post('/api/proposals')
                .set('Authorization', `Bearer ${freelancerToken}`)
                .send({
                    projectId: projectId,
                    bidAmount: 800,
                    coverLetter: 'Another proposal',
                });

            expect(response.status).toBe(400);
        });

        it('should get proposals for project', async () => {
            const response = await request(app)
                .get(`/api/proposals/project/${projectId}`)
                .set('Authorization', `Bearer ${clientToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBeGreaterThan(0);
        });

        it('should accept proposal as client', async () => {
            const response = await request(app)
                .put(`/api/proposals/${proposalId}/accept`)
                .set('Authorization', `Bearer ${clientToken}`);

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('ACCEPTED');
        });

        it('should update project status after acceptance', async () => {
            const response = await request(app)
                .get(`/api/projects/${projectId}`)
                .set('Authorization', `Bearer ${clientToken}`);

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('IN_PROGRESS');
            expect(response.body.assignedFreelancerId).toBe(freelancerId);
        });
    });
});
