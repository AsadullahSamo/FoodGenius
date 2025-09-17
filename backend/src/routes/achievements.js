import { Router } from 'express';
import * as ctrl from '../controllers/achievementsController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', requireAuth, ctrl.awardAchievement);
router.get('/', requireAuth, ctrl.listAchievements);

export default router;
