import { ActivityLog, Notification } from '../models/index.js';
import { sanitizeMetadata } from '../utils/helpers.js';

export async function logActivity({
  actor = 'system',
  actorId = null,
  action,
  entityType,
  entityId = null,
  summary,
  metadata = {},
  ipAddress = '',
}) {
  try {
    await ActivityLog.create({
      actor,
      actorId,
      action,
      entityType,
      entityId: entityId ? String(entityId) : null,
      summary,
      metadata: sanitizeMetadata(metadata),
      ipAddress,
    });
  } catch {
    // Non-blocking audit log fallback
  }
}

export async function createNotification({
  type,
  title,
  message,
  severity = 'info',
  link = '/admin/dashboard',
  referenceId = null,
}, session = null) {
  const payload = {
    type,
    title,
    message,
    severity,
    link,
    referenceId: referenceId ? String(referenceId) : null,
  };
  if (session) {
    const docs = await Notification.create([payload], { session });
    return docs[0];
  }
  return Notification.create(payload);
}
