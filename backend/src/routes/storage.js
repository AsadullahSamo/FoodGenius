import { Router } from 'express';
import * as ctrl from '../controllers/storageController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

// Placeholder for generating S3 pre-signed upload URL
router.post('/presign', requireAuth, ctrl.getPresignedUrl);

// Placeholder for deleting an object
router.delete('/object', requireAuth, ctrl.deleteObject);

export default router;
