import express from 'express';
import {
    createDispute,
    getDisputes,
    resolveDispute,
} from '../controllers/disputeController';
import { authorize, protect } from '../middleware/auth';

const router = express.Router();

router.use(protect);

router.post('/', createDispute);
router.get('/', authorize('ADMIN'), getDisputes);
router.patch('/:id/resolve', authorize('ADMIN'), resolveDispute);

export default router;
