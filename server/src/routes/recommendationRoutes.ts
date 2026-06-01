import { Router } from 'express';
import { protect, authorize } from '../middleware/auth';
import { getProjectRecommendations, getSimilarProjectsHandler } from '../controllers/recommendationController';

const router = Router();

router.get('/projects', protect, authorize('FREELANCER'), getProjectRecommendations);
router.get('/similar/:projectId', protect, getSimilarProjectsHandler);

export default router;
