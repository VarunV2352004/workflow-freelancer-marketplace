import express from 'express';
import {
    processPayment,
    getTransactions,
    getProjectEscrowSummary,
} from '../controllers/paymentController';
import { protect } from '../middleware/auth';

const router = express.Router();

router.post('/', protect, processPayment);
router.get('/', protect, getTransactions);
router.get('/project/:projectId', protect, getProjectEscrowSummary);

export default router;
