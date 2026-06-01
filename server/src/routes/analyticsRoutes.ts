import express from 'express';
import { getFreelancerStats, getClientStats } from '../controllers/analyticsController';
import { protect } from '../middleware/auth';

const router = express.Router();

router.get('/freelancer', protect, getFreelancerStats);
router.get('/client', protect, getClientStats);

export default router;
