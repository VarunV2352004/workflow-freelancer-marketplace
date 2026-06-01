import express from 'express';
import { getFileById, getProjectFiles } from '../controllers/fileController';
import { protect } from '../middleware/auth';

const router = express.Router();

router.get('/:id', protect, getFileById);
router.get('/project/:projectId', protect, getProjectFiles);

export default router;
