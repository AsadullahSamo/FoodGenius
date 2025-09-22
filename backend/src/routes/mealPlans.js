import { Router } from 'express';
import * as ctrl from '../controllers/mealPlansController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getGroceryList } from '../controllers/mealPlansGroceryController.js';

const router = Router();

router.post('/', requireAuth, ctrl.createMealPlan);
router.get('/', requireAuth, ctrl.listMealPlans);
router.get('/:id', requireAuth, ctrl.getMealPlan);
router.put('/:id', requireAuth, ctrl.updateMealPlan);
router.delete('/:id', requireAuth, ctrl.deleteMealPlan);

// Grocery list for a specific meal plan
router.get('/:id/grocery-list', requireAuth, getGroceryList);

// Range grocery list (week/month) and CSV export
router.get('/grocery-list', requireAuth, getGroceryList);

export default router;
