import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { remove, update, markHelpful } from '../controllers/reviewsController.js';

const router = Router();

router.delete('/:reviewId', requireAuth, remove);
router.put('/:reviewId', requireAuth, update);
router.post('/:reviewId/helpful', requireAuth, markHelpful);

export default router;
