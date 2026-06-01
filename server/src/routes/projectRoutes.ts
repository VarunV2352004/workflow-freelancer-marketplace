import express from 'express';
import { createProject, getProjects, getProjectById, getMyProjects, updateProjectStatus } from '../controllers/projectController';
import { protect, authorize } from '../middleware/auth';

const router = express.Router();

router.post('/', protect, authorize('CLIENT'), createProject);
router.get('/', getProjects);
router.get('/my', protect, getMyProjects);
router.get('/:id', protect, getProjectById);
router.patch('/:id/status', protect, updateProjectStatus);

export default router;
