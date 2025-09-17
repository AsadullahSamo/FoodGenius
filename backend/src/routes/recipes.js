import { Router } from 'express';
import * as ctrl from '../controllers/recipesController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', requireAuth, ctrl.createRecipe);
router.get('/', ctrl.listRecipes);
router.get('/:id', ctrl.getRecipe);
router.put('/:id', requireAuth, ctrl.updateRecipe);
router.delete('/:id', requireAuth, ctrl.deleteRecipe);

export default router;
