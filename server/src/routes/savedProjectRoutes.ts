
import express from 'express';
import { protect } from '../middleware/auth';
import { toggleSavedProject, getSavedProjects } from '../controllers/savedProjectController';

const router = express.Router();

router.use(protect);

router.post('/toggle', toggleSavedProject);
router.get('/', getSavedProjects);

export default router;
