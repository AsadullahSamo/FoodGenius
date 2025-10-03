import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { feed, follow, unfollow, recipeStats, trending, leaderboard } from '../controllers/communityController.js';

const router = Router();

router.get('/feed', requireAuth, feed);
router.post('/follow', requireAuth, follow);
router.post('/unfollow', requireAuth, unfollow);
router.get('/recipes/:id/stats', recipeStats);
router.get('/trending', trending);
router.get('/leaderboard', leaderboard);

export default router;