import { Router } from 'express';
import * as ctrl from '../controllers/sustainabilityController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

// GET /api/sustainability/report?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/report', requireAuth, ctrl.getMockReport);

// GET /api/sustainability/suggestions?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/suggestions', requireAuth, ctrl.getMockSuggestions);

// GET /api/sustainability/compare?recipeIds=a,b,c
router.get('/compare', requireAuth, ctrl.compareRecipes);

export default router;
