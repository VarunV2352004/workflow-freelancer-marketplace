import express from 'express';
import {
    getAdminStats,
    listProjects,
    listUsers,
    updateUserRole,
    toggleUserBlock,
} from '../controllers/adminController';
import { authorize, protect } from '../middleware/auth';

const router = express.Router();

router.use(protect, authorize('ADMIN'));

router.get('/stats', getAdminStats);
router.get('/users', listUsers);
router.get('/projects', listProjects);
router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/block', toggleUserBlock);

export default router;

