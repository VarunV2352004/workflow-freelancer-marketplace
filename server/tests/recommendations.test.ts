import { getRecommendedProjects, getSimilarProjects } from '../src/services/recommendationService';
import prisma from '../src/config/db';

describe('Advanced Feature - AI Recommendations', () => {
    let freelancerId: string;
    let projectId1: string;
    let projectId2: string;

    beforeAll(async () => {
        // Create freelancer with skills
        const freelancer = await prisma.user.create({
            data: {
                email: `rec-freelancer-${Date.now()}@test.com`,
                password: 'hashed',
                role: 'FREELANCER',
                profile: {
                    create: {
                        firstName: 'Test',
                        lastName: 'Freelancer',
                        skills: ['React', 'Node.js', 'TypeScript'],
                        bio: 'Experienced full-stack developer',
                    },
                },
            },
        });
        freelancerId = freelancer.id;

        // Create client
        const client = await prisma.user.create({
            data: {
                email: `rec-client-${Date.now()}@test.com`,
                password: 'hashed',
                role: 'CLIENT',
                profile: {
                    create: { firstName: 'Test', lastName: 'Client' },
                },
            },
        });

        // Create matching project
        const project1 = await prisma.project.create({
            data: {
                title: 'React Developer Needed',
                description: 'Need a React and TypeScript developer for frontend work',
                budget: 1000,
                clientId: client.id,
                skillsRequired: ['React', 'TypeScript'],
                status: 'OPEN',
            },
        });
        projectId1 = project1.id;

        // Create non-matching project
        const project2 = await prisma.project.create({
            data: {
                title: 'Python Data Science Project',
                description: 'Looking for Python and ML expert',
                budget: 1500,
                clientId: client.id,
                skillsRequired: ['Python', 'Machine Learning'],
                status: 'OPEN',
            },
        });
        projectId2 = project2.id;
    });

    afterAll(async () => {
        await prisma.project.deleteMany({ where: { id: { in: [projectId1, projectId2] } } });
        await prisma.user.deleteMany({ where: { id: freelancerId } });
        await prisma.$disconnect();
    });

    describe('15. Recommendation Algorithm', () => {
        it('should return recommendations for freelancer', async () => {
            const recommendations = await getRecommendedProjects(freelancerId, 10, 0.1);

            expect(Array.isArray(recommendations)).toBe(true);
            expect(recommendations.length).toBeGreaterThan(0);
        });

        it('should rank matching project higher', async () => {
            const recommendations = await getRecommendedProjects(freelancerId, 10, 0);

            const matchingProject = recommendations.find(r => r.project.id === projectId1);
            const nonMatchingProject = recommendations.find(r => r.project.id === projectId2);

            if (matchingProject && nonMatchingProject) {
                expect(matchingProject.score).toBeGreaterThan(nonMatchingProject.score);
            }
        });

        it('should include matched skills in results', async () => {
            const recommendations = await getRecommendedProjects(freelancerId, 10, 0);

            const matchingProject = recommendations.find(r => r.project.id === projectId1);

            expect(matchingProject).toBeDefined();
            expect(matchingProject!.matchedSkills.length).toBeGreaterThan(0);
            expect(matchingProject!.matchedSkills).toContain('React');
        });

        it('should calculate similarity score correctly', async () => {
            const recommendations = await getRecommendedProjects(freelancerId, 10, 0);

            recommendations.forEach(rec => {
                expect(rec.score).toBeGreaterThanOrEqual(0);
                expect(rec.score).toBeLessThanOrEqual(1);
            });
        });

        it('should exclude projects already proposed to', async () => {
            // Create proposal
            await prisma.proposal.create({
                data: {
                    projectId: projectId1,
                    freelancerId: freelancerId,
                    bidAmount: 900,
                    coverLetter: 'Test',
                    status: 'PENDING',
                },
            });

            const recommendations = await getRecommendedProjects(freelancerId, 10, 0);

            const alreadyProposed = recommendations.find(r => r.project.id === projectId1);
            expect(alreadyProposed).toBeUndefined();
        });

        it('should find similar projects', async () => {
            const similar = await getSimilarProjects(projectId1, 5);

            expect(Array.isArray(similar)).toBe(true);
        });

        it('should not include the same project in similar results', async () => {
            const similar = await getSimilarProjects(projectId1, 5);

            const sameProject = similar.find(s => s.project.id === projectId1);
            expect(sameProject).toBeUndefined();
        });
    });
});
