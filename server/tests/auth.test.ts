import request from 'supertest';
import { app } from '../src/app';
import prisma from '../src/config/db';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';

describe('Core Features - Authentication & Authorization', () => {
    let clientToken: string;
    let freelancerToken: string;
    let clientId: string;
    let freelancerId: string;

    beforeAll(async () => {
        // Clean up test users
        await prisma.user.deleteMany({
            where: {
                email: {
                    in: ['test-client@test.com', 'test-freelancer@test.com'],
                },
            },
        });
    });

    afterAll(async () => {
        await prisma.$disconnect();
    });

    describe('1. User Registration', () => {
        it('should register a client successfully', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send({
                    email: 'test-client@test.com',
                    password: 'Test123!',
                    role: 'CLIENT',
                    firstName: 'Test',
                    lastName: 'Client',
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('token');
            expect(response.body.user.role).toBe('CLIENT');

            clientToken = response.body.token;
            clientId = response.body.user.id;
        });

        it('should register a freelancer successfully', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send({
                    email: 'test-freelancer@test.com',
                    password: 'Test123!',
                    role: 'FREELANCER',
                    firstName: 'Test',
                    lastName: 'Freelancer',
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('token');
            expect(response.body.user.role).toBe('FREELANCER');

            freelancerToken = response.body.token;
            freelancerId = response.body.user.id;
        });

        it('should reject duplicate email registration', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send({
                    email: 'test-client@test.com',
                    password: 'Test123!',
                    role: 'CLIENT',
                    firstName: 'Duplicate',
                    lastName: 'User',
                });

            expect(response.status).toBe(400);
        });
    });

    describe('2. User Login', () => {
        it('should login client with correct credentials', async () => {
            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'test-client@test.com',
                    password: 'Test123!',
                });

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('token');
            expect(response.body.user.email).toBe('test-client@test.com');
        });

        it('should reject login with wrong password', async () => {
            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'test-client@test.com',
                    password: 'WrongPassword',
                });

            expect(response.status).toBe(401);
        });

        it('should reject login with non-existent email', async () => {
            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'nonexistent@test.com',
                    password: 'Test123!',
                });

            expect(response.status).toBe(401);
        });
    });

    describe('3. Role-Based Access Control', () => {
        it('should allow client to access client-only routes', async () => {
            const response = await request(app)
                .get('/api/projects/my')
                .set('Authorization', `Bearer ${clientToken}`);

            expect(response.status).toBe(200);
        });

        it('should allow freelancer to access freelancer-only routes', async () => {
            const response = await request(app)
                .get('/api/proposals/my')
                .set('Authorization', `Bearer ${freelancerToken}`);

            expect(response.status).toBe(200);
        });

        it('should reject unauthorized access', async () => {
            const response = await request(app)
                .get('/api/projects/my');

            expect(response.status).toBe(401);
        });
    });

    describe('4. JWT Token Validation', () => {
        it('should reject invalid token', async () => {
            const response = await request(app)
                .get('/api/projects/my')
                .set('Authorization', 'Bearer invalid-token');

            expect(response.status).toBe(401);
        });

        it('should reject expired token', async () => {
            const expiredToken = jwt.sign(
                { id: clientId, role: 'CLIENT' },
                process.env.JWT_SECRET as string,
                { expiresIn: '0s' }
            );

            const response = await request(app)
                .get('/api/projects/my')
                .set('Authorization', `Bearer ${expiredToken}`);

            expect(response.status).toBe(401);
        });
    });
});
