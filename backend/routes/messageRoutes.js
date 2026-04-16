import express from 'express';
import { sendMessage, getMessages, getChatInsights } from '../controllers/messageController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/send', protect, sendMessage);
router.get('/:chatRoomId', protect, getMessages);
router.get('/insights/:chatRoomId', protect, getChatInsights);

export default router;
