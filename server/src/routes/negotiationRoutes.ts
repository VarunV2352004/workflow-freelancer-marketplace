import { Router } from 'express';
import { protect } from '../middleware/auth';
import {
    createNegotiation,
    respondToNegotiation,
    getNegotiations,
} from '../controllers/negotiationController';

const router = Router();

router.post('/', protect, createNegotiation);
router.put('/:id/respond', protect, respondToNegotiation);
router.get('/proposal/:proposalId', protect, getNegotiations);

export default router;
