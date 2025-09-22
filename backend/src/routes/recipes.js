import { Router } from 'express';
import * as ctrl from '../controllers/recipesController.js';
import * as reviewsCtrl from '../controllers/reviewsController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', requireAuth, ctrl.createRecipe);
router.get('/', ctrl.listRecipes);
router.get('/:id', ctrl.getRecipe);
router.put('/:id', requireAuth, ctrl.updateRecipe);
router.delete('/:id', requireAuth, ctrl.deleteRecipe);

// Reviews
router.post('/:id/reviews', requireAuth, reviewsCtrl.create);
router.get('/:id/reviews', reviewsCtrl.list);

// Optimize a recipe for a region (mock cultural substitutions)
router.post('/:id/optimize', requireAuth, ctrl.optimizeRecipeByRegion);

export default router;
