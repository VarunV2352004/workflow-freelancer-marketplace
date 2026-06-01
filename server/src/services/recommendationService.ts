import prisma from '../config/db';

interface ProjectScore {
    project: any;
    score: number;
    matchedSkills: string[];
}

/**
 * Calculate skill overlap between freelancer and project
 */
function calculateSkillMatch(freelancerSkills: string[], projectSkills: string[]): number {
    if (!freelancerSkills.length || !projectSkills.length) return 0;

    const freelancerSet = new Set(freelancerSkills.map(s => s.toLowerCase()));
    const projectSet = new Set(projectSkills.map(s => s.toLowerCase()));

    const intersection = new Set([...freelancerSet].filter(x => projectSet.has(x)));
    const union = new Set([...freelancerSet, ...projectSet]);

    // Jaccard similarity
    return intersection.size / union.size;
}

/**
 * Calculate text similarity using simple keyword matching
 */
function calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = text1.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const words2 = text2.toLowerCase().split(/\s+/).filter(w => w.length > 3);

    const set1 = new Set(words1);
    const set2 = new Set(words2);

    const intersection = new Set([...set1].filter(x => set2.has(x)));
    const union = new Set([...set1, ...set2]);

    return intersection.size / Math.max(union.size, 1);
}

/**
 * Get recommended projects for a freelancer
 */
export async function getRecommendedProjects(
    freelancerId: string,
    limit: number = 10,
    minScore: number = 0.1,
    filters: {
        minBudget?: number;
        maxBudget?: number;
        skills?: string[];
    } = {}
): Promise<ProjectScore[]> {
    // Get freelancer profile
    const freelancer = await prisma.user.findUnique({
        where: { id: freelancerId },
        include: { profile: true },
    });

    if (!freelancer || !freelancer.profile) {
        return [];
    }

    const freelancerSkills = freelancer.profile.skills || [];
    const freelancerBio = freelancer.profile.bio || '';

    const where: any = {
        status: 'OPEN',
        NOT: {
            proposals: {
                some: {
                    freelancerId: freelancerId,
                },
            },
        },
    };

    if (filters.minBudget || filters.maxBudget) {
        where.budget = {};
        if (filters.minBudget) where.budget.gte = filters.minBudget;
        if (filters.maxBudget) where.budget.lte = filters.maxBudget;
    }

    if (filters.skills && filters.skills.length > 0) {
        where.skillsRequired = {
            hasSome: filters.skills
        };
    }

    // Get open projects (excluding ones the freelancer already proposed to)
    const projects = await prisma.project.findMany({
        where,
        include: {
            client: {
                select: {
                    id: true,
                    email: true,
                    profile: true,
                },
            },
            proposals: {
                select: { id: true },
            },
        },
        take: 100, // Limit to prevent performance issues
    });

    // Score each project
    const scoredProjects: ProjectScore[] = projects.map(project => {
        const projectSkills = project.skillsRequired || [];
        const projectText = `${project.title} ${project.description}`;

        // Calculate skill match (weighted 70%)
        const skillScore = calculateSkillMatch(freelancerSkills, projectSkills);

        // Calculate text similarity (weighted 30%)
        const textScore = calculateTextSimilarity(freelancerBio, projectText);

        // Combined score
        const score = skillScore * 0.7 + textScore * 0.3;

        // Find matched skills
        const matchedSkills = projectSkills.filter(ps =>
            freelancerSkills.some(fs => fs.toLowerCase() === ps.toLowerCase())
        );

        return {
            project,
            score,
            matchedSkills,
        };
    });

    // Filter by minimum score and sort
    return scoredProjects
        .filter(sp => sp.score >= minScore)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
}

/**
 * Get similar projects (for clients to see what's trending)
 */
export async function getSimilarProjects(
    projectId: string,
    limit: number = 5
): Promise<ProjectScore[]> {
    const targetProject = await prisma.project.findUnique({
        where: { id: projectId },
    });

    if (!targetProject) {
        return [];
    }

    const projects = await prisma.project.findMany({
        where: {
            id: { not: projectId },
            status: 'OPEN',
        },
        include: {
            client: {
                select: {
                    id: true,
                    email: true,
                    profile: true,
                },
            },
        },
        take: 50,
    });

    const scoredProjects: ProjectScore[] = projects.map(project => {
        const skillScore = calculateSkillMatch(
            targetProject.skillsRequired || [],
            project.skillsRequired || []
        );

        const textScore = calculateTextSimilarity(
            `${targetProject.title} ${targetProject.description}`,
            `${project.title} ${project.description}`
        );

        const score = skillScore * 0.6 + textScore * 0.4;

        const matchedSkills = (project.skillsRequired || []).filter(ps =>
            (targetProject.skillsRequired || []).some(ts => ts.toLowerCase() === ps.toLowerCase())
        );

        return {
            project,
            score,
            matchedSkills,
        };
    });

    return scoredProjects
        .filter(sp => sp.score > 0.2)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
}
