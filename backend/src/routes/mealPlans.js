import { Router } from 'express';
import * as ctrl from '../controllers/mealPlansController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', requireAuth, ctrl.createMealPlan);
router.get('/', requireAuth, ctrl.listMealPlans);
router.get('/:id', requireAuth, ctrl.getMealPlan);
router.put('/:id', requireAuth, ctrl.updateMealPlan);
router.delete('/:id', requireAuth, ctrl.deleteMealPlan);

export default router;
