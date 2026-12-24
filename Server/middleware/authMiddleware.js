import { User } from '../models/index.js';
import { AppError, asyncHandler } from '../utils/helpers.js';

export const requireAdmin = asyncHandler(async (req, _res, next) => {
  if (!req.session || !req.session.adminId || req.session.role !== 'admin') {
    throw new AppError(401, 'Administrator authentication is required.', 'UNAUTHORIZED');
  }

  const admin = await User.findById(req.session.adminId).select('-passwordHash');
  if (!admin || !admin.isActive || admin.role !== 'admin') {
    req.session.destroy(() => {});
    throw new AppError(401, 'Administrator session is no longer valid.', 'UNAUTHORIZED');
  }

  // Invalidate sessions created before password change
  if (req.session.passwordVersion !== admin.passwordVersion) {
    req.session.destroy(() => {});
    throw new AppError(401, 'Session expired after password update. Please sign in again.', 'SESSION_INVALIDATED');
  }

  req.admin = admin;
  next();
});
