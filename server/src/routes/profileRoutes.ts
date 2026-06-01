import express from 'express';
import { getProfile, updateProfile, getFreelancerProfile } from '../controllers/profileController';
import { protect } from '../middleware/auth';

const router = express.Router();

router.get('/', protect, getProfile);
router.put('/', protect, updateProfile);
router.get('/:id', getFreelancerProfile);

export default router;

