import express from 'express';
import {
    approveMilestone,
    createMilestone,
    deliverMilestone,
    fundMilestone,
    listMilestones,
} from '../controllers/milestoneController';
import { authorize, protect } from '../middleware/auth';

const router = express.Router();

router.get('/project/:projectId', protect, listMilestones);
router.post('/', protect, authorize('CLIENT'), createMilestone);
router.post('/:id/fund', protect, authorize('CLIENT'), fundMilestone);
router.post('/:id/deliver', protect, authorize('FREELANCER'), deliverMilestone);
router.post('/:id/approve', protect, authorize('CLIENT'), approveMilestone);

export default router;

