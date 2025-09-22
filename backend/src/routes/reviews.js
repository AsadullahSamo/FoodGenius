import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { remove } from '../controllers/reviewsController.js';

const router = Router();

router.delete('/:reviewId', requireAuth, remove);

export default router;
