import { Router } from 'express';
import * as ctrl from '../controllers/socialSharesController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', requireAuth, ctrl.createShare);
router.get('/', requireAuth, ctrl.listShares);

export default router;
