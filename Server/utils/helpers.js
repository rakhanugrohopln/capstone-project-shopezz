import crypto from 'crypto';

export function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function escapeRegex(text) {
  return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function formatRupiah(amount) {
  const n = Math.round(Number(amount || 0));
  return `Rp ${n.toLocaleString('en-US')}`;
}

export function sanitizeMetadata(obj) {
  if (!obj || typeof obj !== 'object') return {};
  const blocked = ['password', 'passwordhash', 'secret', 'token', 'cookie', 'authorization', 'csrf'];
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (blocked.some((b) => k.toLowerCase().includes(b))) {
      clean[k] = '[REDACTED]';
    } else if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
      clean[k] = sanitizeMetadata(v);
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export class AppError extends Error {
  constructor(statusCode, message, code = 'ERROR', details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

export function getJakartaDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}${m}${d}`;
}

export function parseDateRangeJakarta(range, customStart, customEnd) {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = Number(parts.find((p) => p.type === 'year')?.value);
  const m = Number(parts.find((p) => p.type === 'month')?.value);
  const d = Number(parts.find((p) => p.type === 'day')?.value);

  // Asia/Jakarta is UTC+7 with no DST
  const toUtcStart = (yr, mo, dy) => new Date(Date.UTC(yr, mo - 1, dy, -7, 0, 0, 0));
  const toUtcEnd = (yr, mo, dy) => new Date(Date.UTC(yr, mo - 1, dy, 16, 59, 59, 999));

  switch (range) {
    case 'today':
      return { startDate: toUtcStart(y, m, d), endDate: toUtcEnd(y, m, d), label: 'Today' };
    case 'yesterday':
      return { startDate: toUtcStart(y, m, d - 1), endDate: toUtcEnd(y, m, d - 1), label: 'Yesterday' };
    case 'last7':
    case '7d':
      return { startDate: toUtcStart(y, m, d - 6), endDate: toUtcEnd(y, m, d), label: 'Last 7 Days' };
    case 'last30':
    case '30d':
      return { startDate: toUtcStart(y, m, d - 29), endDate: toUtcEnd(y, m, d), label: 'Last 30 Days' };
    case 'thisMonth':
      return { startDate: toUtcStart(y, m, 1), endDate: toUtcEnd(y, m, d), label: 'This Month' };
    case 'lastMonth': {
      const start = toUtcStart(y, m - 1, 1);
      const end = new Date(toUtcStart(y, m, 1).getTime() - 1);
      return { startDate: start, endDate: end, label: 'Last Month' };
    }
    case 'thisYear':
      return { startDate: toUtcStart(y, 1, 1), endDate: toUtcEnd(y, m, d), label: 'This Year' };
    case 'custom': {
      if (customStart && customEnd) {
        const s = new Date(`${customStart}T00:00:00+07:00`);
        const e = new Date(`${customEnd}T23:59:59.999+07:00`);
        if (!Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime()) && s <= e) {
          return { startDate: s, endDate: e, label: `${customStart} to ${customEnd}` };
        }
      }
      return { startDate: toUtcStart(y, m, d - 29), endDate: toUtcEnd(y, m, d), label: 'Last 30 Days' };
    }
    case 'all':
    default:
      return { startDate: null, endDate: null, label: 'All Time' };
  }
}

export function isValidObjectId(id) {
  return typeof id === 'string' && /^[a-fA-F0-9]{24}$/.test(id);
}

export function csvCell(val) {
  const s = String(val ?? '');
  // Prevent CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
