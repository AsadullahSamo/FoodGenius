import { Router } from 'express';
import { createImpact, listImpacts, getImpact, updateImpact, deleteImpact } from '../controllers/ingredientImpactsController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

// public list/get
router.get('/', listImpacts);
router.get('/:name', getImpact);

// admin-style CRUD protected routes
router.post('/', requireAuth, createImpact);
router.patch('/:id', requireAuth, updateImpact);
router.delete('/:id', requireAuth, deleteImpact);

export default router;
