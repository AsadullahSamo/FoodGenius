import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireAdmin } from '../middleware/adminMiddleware.js';
import { moderateReview, bulkModerate } from '../controllers/contentModerationController.js';

const router = Router();

// Simple auth-gated moderation endpoints (role checks can be added later)
router.post('/reviews/:reviewId/moderate', requireAuth, requireAdmin, moderateReview);
router.post('/bulk', requireAuth, requireAdmin, bulkModerate);

export default router;