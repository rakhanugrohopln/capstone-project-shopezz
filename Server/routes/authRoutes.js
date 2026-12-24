import { Router } from 'express';
import {
  getCsrfToken,
  loginAdmin,
  logoutAdmin,
  getCurrentAdmin,
  getAuthSessionStatus,
  changeAdminPassword,
} from '../controllers/authController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { loginLimiter } from '../middleware/rateLimiters.js';
import { validateBody, loginSchema, changePasswordSchema } from '../validators/schemas.js';

const router = Router();

router.get('/csrf', getCsrfToken);
router.get('/session', getAuthSessionStatus);
router.post('/login', loginLimiter, validateBody(loginSchema), loginAdmin);
router.post('/logout', logoutAdmin);
router.get('/me', requireAdmin, getCurrentAdmin);
router.patch('/change-password', requireAdmin, validateBody(changePasswordSchema), changeAdminPassword);

export default router;
