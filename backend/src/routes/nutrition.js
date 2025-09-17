import { Router } from 'express';
import * as ctrl from '../controllers/nutritionController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', requireAuth, ctrl.createEntry);
router.get('/', requireAuth, ctrl.listEntries);
router.get('/:id', requireAuth, ctrl.getEntry);
router.delete('/:id', requireAuth, ctrl.deleteEntry);

export default router;
