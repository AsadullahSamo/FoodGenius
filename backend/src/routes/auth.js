import { Router } from 'express';
import { register, login, getProfile, updateProfile, getMe, getAllUsers, changePassword, deleteProfile } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/profile', requireAuth, getProfile);
router.patch('/profile', requireAuth, updateProfile);
router.post('/change-password', requireAuth, changePassword);
router.delete('/profile', requireAuth, deleteProfile);
// Alias for convenience in tests/clients
router.get('/me', requireAuth, getMe);
// Get all users for community features
router.get('/users', getAllUsers);

export default router;
