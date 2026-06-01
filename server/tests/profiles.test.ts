import prisma from '../src/config/db';

describe('User Profile & Search Features', () => {
    let userId: string;

    beforeAll(async () => {
        const user = await prisma.user.create({
            data: {
                email: `profile-${Date.now()}@test.com`,
                password: 'hashed',
                role: 'FREELANCER',
                profile: {
                    create: {
                        firstName: 'John',
                        lastName: 'Doe',
                        bio: 'Full-stack developer with 5 years experience',
                        skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL'],
                        hourlyRate: 50,
                        company: 'Freelance',
                    },
                },
            },
        });
        userId = user.id;
    });

    afterAll(async () => {
        await prisma.user.deleteMany({ where: { id: userId } });
        await prisma.$disconnect();
    });

    describe('Profile Management', () => {
        it('should retrieve user profile', async () => {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                include: { profile: true },
            });

            expect(user).toBeDefined();
            expect(user?.profile).toBeDefined();
            expect(user?.profile?.firstName).toBe('John');
        });

        it('should update profile skills', async () => {
            const updated = await prisma.profile.update({
                where: { userId: userId },
                data: {
                    skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Docker'],
                },
            });

            expect(updated.skills).toContain('Docker');
            expect(updated.skills.length).toBe(5);
        });

        it('should update hourly rate', async () => {
            const updated = await prisma.profile.update({
                where: { userId: userId },
                data: { hourlyRate: 60 },
            });

            expect(updated.hourlyRate).toBe(60);
        });

        it('should update bio', async () => {
            const newBio = 'Senior full-stack developer with 5+ years experience';

            const updated = await prisma.profile.update({
                where: { userId: userId },
                data: { bio: newBio },
            });

            expect(updated.bio).toBe(newBio);
        });
    });

    describe('Search & Discovery', () => {
        it('should find users by skills', async () => {
            const users = await prisma.user.findMany({
                where: {
                    profile: {
                        skills: {
                            hasSome: ['React'],
                        },
                    },
                },
                include: { profile: true },
            });

            expect(users.length).toBeGreaterThan(0);
            expect(users[0].profile?.skills).toContain('React');
        });

        it('should find users by role', async () => {
            const freelancers = await prisma.user.findMany({
                where: { role: 'FREELANCER' },
                include: { profile: true },
            });

            expect(freelancers.length).toBeGreaterThan(0);
            expect(freelancers.every(u => u.role === 'FREELANCER')).toBe(true);
        });

        it('should search profiles by name', async () => {
            const profiles = await prisma.profile.findMany({
                where: {
                    OR: [
                        { firstName: { contains: 'John', mode: 'insensitive' } },
                        { lastName: { contains: 'Doe', mode: 'insensitive' } },
                    ],
                },
            });

            expect(profiles.length).toBeGreaterThan(0);
        });
    });

    describe('Profile Validation', () => {
        it('should have required fields', async () => {
            const profile = await prisma.profile.findUnique({
                where: { userId: userId },
            });

            expect(profile?.firstName).toBeDefined();
            expect(profile?.lastName).toBeDefined();
        });

        it('should store skills as array', async () => {
            const profile = await prisma.profile.findUnique({
                where: { userId: userId },
            });

            expect(Array.isArray(profile?.skills)).toBe(true);
        });

        it('should have valid hourly rate', async () => {
            const profile = await prisma.profile.findUnique({
                where: { userId: userId },
            });

            if (profile?.hourlyRate) {
                expect(profile.hourlyRate).toBeGreaterThan(0);
            }
        });
    });
});
