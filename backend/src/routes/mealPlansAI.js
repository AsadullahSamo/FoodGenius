import { Router } from 'express';
import * as ctrl from '../controllers/mealPlansAIController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

// POST /api/meal-plans/ai/recommendations
router.post('/recommendations', requireAuth, ctrl.getRecommendations);

// POST /api/meal-plans/ai/auto-generate
router.post('/auto-generate', requireAuth, ctrl.autoGeneratePlan);

export default router;
