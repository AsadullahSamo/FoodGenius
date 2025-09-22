import { Router } from 'express';
import * as ctrl from '../controllers/nutritionAIController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

// POST /api/nutrition/ai/parse
router.post('/parse', requireAuth, ctrl.parseMeals);

// GET /api/nutrition/ai/report?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/report', requireAuth, ctrl.getMockReport);

// GET /api/nutrition/ai/suggestions?date=YYYY-MM-DD
router.get('/suggestions', requireAuth, ctrl.getMockSuggestions);

// GET /api/nutrition/ai/patterns?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/patterns', requireAuth, ctrl.getMockPatterns);

// GET /api/nutrition/ai/calorie-guard?date=YYYY-MM-DD
router.get('/calorie-guard', requireAuth, ctrl.getMockCalorieGuard);

// GET /api/nutrition/ai/deficiencies?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/deficiencies', requireAuth, ctrl.getMockDeficiencies);

export default router;
