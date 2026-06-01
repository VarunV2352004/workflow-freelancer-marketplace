import express from 'express';
import { getMessages, sendMessage, getUnreadCount, markAsRead } from '../controllers/messageController';
import { protect } from '../middleware/auth';

const router = express.Router();

router.get('/unread/count', protect, getUnreadCount);
router.get('/:projectId', protect, getMessages);
router.post('/', protect, sendMessage);
router.put('/:projectId/read', protect, markAsRead);

export default router;
