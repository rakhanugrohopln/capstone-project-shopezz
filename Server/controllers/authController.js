import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { AppError, asyncHandler } from '../utils/helpers.js';
import { issueCsrfCookie } from '../middleware/sessionAndCsrf.js';
import { logActivity } from '../services/activityService.js';

export const getCsrfToken = (req, res) => {
  const token = issueCsrfCookie(req, res);
  if (typeof req.ensureGuestSession === 'function') {
    req.ensureGuestSession();
  }
  res.json({ success: true, csrfToken: token });
};

export const loginAdmin = asyncHandler(async (req, res) => {
  const { username, password } = req.validatedBody;
  const normalizedUsername = username.trim().toLowerCase();

  const user = await User.findOne({ username: normalizedUsername, role: 'admin' }).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new AppError(401, 'Invalid username or password.', 'INVALID_CREDENTIALS');
  }

  // Exact password match — preserves intentional whitespace
  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    await logActivity({
      actor: normalizedUsername,
      action: 'admin_login_failed',
      entityType: 'auth',
      summary: `Failed administrator sign-in attempt for "${normalizedUsername}".`,
      ipAddress: req.ip,
    });
    throw new AppError(401, 'Invalid username or password.', 'INVALID_CREDENTIALS');
  }

  await new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });

  req.session.adminId = String(user._id);
  req.session.role = user.role;
  req.session.username = user.username;
  req.session.passwordVersion = user.passwordVersion;

  user.lastLogin = new Date();
  await user.save();

  const csrfToken = issueCsrfCookie(req, res);

  await logActivity({
    actor: user.username,
    actorId: user._id,
    action: 'admin_login',
    entityType: 'auth',
    entityId: user._id,
    summary: `Administrator "${user.username}" signed in.`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'Signed in successfully.',
    csrfToken,
    user: {
      id: user._id,
      username: user.username,
      fullName: user.fullName,
      email: user.email || null,
      role: user.role,
      lastLogin: user.lastLogin,
    },
  });
});

export const logoutAdmin = asyncHandler(async (req, res) => {
  const actor = req.session?.username || 'admin';
  const actorId = req.session?.adminId || null;

  await new Promise((resolve) => {
    if (!req.session) return resolve();
    req.session.destroy(() => resolve());
  });

  res.clearCookie('shopez_admin_sid', { path: '/' });

  await logActivity({
    actor,
    actorId,
    action: 'admin_logout',
    entityType: 'auth',
    entityId: actorId,
    summary: `Administrator "${actor}" signed out.`,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Signed out successfully.' });
});

export const getCurrentAdmin = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.admin._id,
      username: req.admin.username,
      fullName: req.admin.fullName,
      email: req.admin.email || null,
      role: req.admin.role,
      lastLogin: req.admin.lastLogin,
      createdAt: req.admin.createdAt,
    },
  });
});

// Public session-status probe returning 200 to prevent noisy 401 console errors on /admin/login
export const getAuthSessionStatus = asyncHandler(async (req, res) => {
  if (!req.session || !req.session.adminId || req.session.role !== 'admin') {
    return res.json({ success: true, authenticated: false, user: null });
  }
  const admin = await User.findById(req.session.adminId).select('-passwordHash');
  if (!admin || !admin.isActive || admin.role !== 'admin' || req.session.passwordVersion !== admin.passwordVersion) {
    return res.json({ success: true, authenticated: false, user: null });
  }
  res.json({
    success: true,
    authenticated: true,
    user: {
      id: admin._id,
      username: admin.username,
      fullName: admin.fullName,
      email: admin.email || null,
      role: admin.role,
      lastLogin: admin.lastLogin,
      createdAt: admin.createdAt,
    },
  });
});

export const changeAdminPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.validatedBody;
  const user = await User.findById(req.admin._id).select('+passwordHash');
  if (!user) {
    throw new AppError(404, 'Administrator account not found.', 'NOT_FOUND');
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError(400, 'Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
  }

  const sameAsCurrent = await bcrypt.compare(newPassword, user.passwordHash);
  if (sameAsCurrent) {
    throw new AppError(400, 'New password must be different from the current password.', 'SAME_PASSWORD');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.passwordVersion = (user.passwordVersion || 1) + 1;
  await user.save();

  // Purge all stored MongoDB sessions for this administrator
  const currentSid = req.sessionID;
  const sessionsCollection = mongoose.connection.db.collection('sessions');
  await sessionsCollection.deleteMany({
    session: { $regex: `"adminId":"${String(user._id)}"` },
  });

  await new Promise((resolve) => {
    req.session.destroy(() => resolve());
  });
  res.clearCookie('shopez_admin_sid', { path: '/' });

  await logActivity({
    actor: user.username,
    actorId: user._id,
    action: 'admin_password_changed',
    entityType: 'auth',
    entityId: user._id,
    summary: `Administrator "${user.username}" updated their password and invalidated active sessions.`,
    metadata: { invalidatedPreviousSid: Boolean(currentSid) },
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'Password updated successfully. All active sessions have been signed out. Please sign in with your new password.',
    requiresRelogin: true,
  });
});
