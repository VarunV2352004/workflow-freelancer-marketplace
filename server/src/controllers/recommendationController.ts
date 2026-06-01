import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { getRecommendedProjects, getSimilarProjects } from '../services/recommendationService';

// Get project recommendations for current freelancer
export const getProjectRecommendations = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);
        if (req.user.role !== 'FREELANCER') {
            throw new AppError('Only freelancers can get project recommendations', 403);
        }

        const limit = parseInt(req.query.limit as string) || 10;
        const minScore = parseFloat(req.query.minScore as string) || 0.1;
        const minBudget = req.query.minBudget ? Number(req.query.minBudget) : undefined;
        const maxBudget = req.query.maxBudget ? Number(req.query.maxBudget) : undefined;
        const skills = req.query.skills ? (req.query.skills as string).split(',').map(s => s.trim()) : undefined;

        const recommendations = await getRecommendedProjects(req.user.id, limit, minScore, {
            minBudget,
            maxBudget,
            skills
        });

        res.json({
            recommendations: recommendations.map(r => ({
                ...r.project,
                matchScore: Math.round(r.score * 100),
                matchedSkills: r.matchedSkills,
            })),
        });
    } catch (error) {
        next(error);
    }
};

// Get similar projects (for clients)
export const getSimilarProjectsHandler = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.user) throw new AppError('Unauthorized', 401);

        const projectId = req.params.projectId;
        const limit = parseInt(req.query.limit as string) || 5;

        const similar = await getSimilarProjects(projectId, limit);

        res.json({
            similar: similar.map(s => ({
                ...s.project,
                similarityScore: Math.round(s.score * 100),
                matchedSkills: s.matchedSkills,
            })),
        });
    } catch (error) {
        next(error);
    }
};
