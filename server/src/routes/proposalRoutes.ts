import express from 'express';
import { createProposal, getProposalsByProject, getMyProposals, acceptProposal, getProposalById } from '../controllers/proposalController';
import { protect, authorize } from '../middleware/auth';

const router = express.Router();

router.post('/', protect, authorize('FREELANCER'), createProposal);
router.get('/project/:projectId', protect, getProposalsByProject); // Client sees proposals for their project
router.get('/my', protect, authorize('FREELANCER'), getMyProposals);
router.get('/:id', protect, getProposalById); // Get single proposal
router.put('/:id/accept', protect, authorize('CLIENT'), acceptProposal);

export default router;
