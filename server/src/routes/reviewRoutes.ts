
import express from 'express';
import { protect } from '../middleware/auth';
import { createReview, getReviews } from '../controllers/reviewController';

const router = express.Router();

router.post('/', protect, createReview);
router.get('/:userId', getReviews);

export default router;
