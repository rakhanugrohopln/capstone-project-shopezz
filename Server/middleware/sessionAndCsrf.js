import crypto from 'crypto';
import { env } from '../config/env.js';
import { sha256 } from '../utils/helpers.js';

export const GUEST_COOKIE_NAME = 'shopez_guest_sid';
export const CSRF_COOKIE_NAME = 'shopez_csrf';

function signValue(raw) {
  const sig = crypto.createHmac('sha256', env.guestCookieSecret).update(raw).digest('hex');
  return `${raw}.${sig}`;
}

function verifySignedValue(cookieVal) {
  if (!cookieVal || typeof cookieVal !== 'string') return null;
  const idx = cookieVal.lastIndexOf('.');
  if (idx <= 0) return null;
  const raw = cookieVal.slice(0, idx);
  const sig = cookieVal.slice(idx + 1);
  const expected = crypto.createHmac('sha256', env.guestCookieSecret).update(raw).digest('hex');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return raw;
}

function isSecureCookie(req) {
  if (env.cookieSecure) return true;
  if (req?.secure) return true;
  const proto = String(req?.headers?.['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return proto === 'https';
}

export function attachGuestSession(req, res, next) {
  const existingCookie = req.cookies?.[GUEST_COOKIE_NAME];
  const verifiedRaw = verifySignedValue(existingCookie);

  if (verifiedRaw) {
    req.guestSessionRaw = verifiedRaw;
    req.guestSessionRef = sha256(verifiedRaw);
    return next();
  }

  // Only issue a cookie for API requests that need it or explicitly initialize
  req.ensureGuestSession = () => {
    if (req.guestSessionRef) return req.guestSessionRef;
    const raw = crypto.randomBytes(32).toString('hex');
    const signed = signValue(raw);
    res.cookie(GUEST_COOKIE_NAME, signed, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isSecureCookie(req),
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      path: '/',
    });
    req.guestSessionRaw = raw;
    req.guestSessionRef = sha256(raw);
    return req.guestSessionRef;
  };

  next();
}

export function requireGuestSession(req, res, next) {
  if (!req.guestSessionRef && typeof req.ensureGuestSession === 'function') {
    req.ensureGuestSession();
  }
  next();
}

export function issueCsrfCookie(req, res) {
  let token = req.cookies?.[CSRF_COOKIE_NAME];
  if (!token || token.length < 32) {
    token = crypto.randomBytes(24).toString('hex');
    res.cookie(CSRF_COOKIE_NAME, token, {
      httpOnly: false, // Must be readable by same-origin client Axios to set X-CSRF-Token
      sameSite: 'lax',
      secure: isSecureCookie(req),
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
    });
  }
  return token;
}

export function csrfProtection(req, res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) return next();

  // Enforce CSRF only when request carries session/guest cookies or targets state-changing endpoints
  const hasCookieAuth = Boolean(req.cookies?.shopez_admin_sid || req.cookies?.[GUEST_COOKIE_NAME]);
  if (!hasCookieAuth && req.path === '/auth/login') {
    // Allow login only when Origin matches explicitly trusted local/public origins
    const origin = req.headers.origin ? String(req.headers.origin).replace(/\/+$/, '') : '';
    const isTrustedLocal = /^http:\/\/(localhost|127\.0\.0\.1):(5173|5174)$/.test(origin);
    if (origin && !env.clientOrigins.includes(origin) && !isTrustedLocal) {
      return res.status(403).json({
        success: false,
        code: 'INVALID_ORIGIN',
        message: 'Cross-origin request denied.',
      });
    }
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || typeof headerToken !== 'string') {
    // Skip CSRF requirement strictly for stateless order tracking POST with token body
    if (req.originalUrl.startsWith('/api/orders/track') && !req.cookies?.shopez_admin_sid) {
      return next();
    }
    return res.status(403).json({
      success: false,
      code: 'INVALID_CSRF_TOKEN',
      message: 'Security validation token is missing. Please refresh the page and try again.',
    });
  }

  const a = Buffer.from(cookieToken);
  const b = Buffer.from(headerToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(403).json({
      success: false,
      code: 'INVALID_CSRF_TOKEN',
      message: 'Security validation token is invalid. Please refresh the page and try again.',
    });
  }

  next();
}
