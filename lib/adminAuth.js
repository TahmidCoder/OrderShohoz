import { createHmac, timingSafeEqual } from 'crypto';

export const ADMIN_COOKIE_NAME = 'admin_session';
const MAX_AGE_SECONDS = 60 * 60 * 24;

function sessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
}

function sign(value, secret) {
  return createHmac('sha256', secret).update(value).digest('hex');
}

export function createAdminSessionToken() {
  const secret = sessionSecret();
  if (!secret) throw new Error('Admin session secret is not configured');
  const payload = `${Date.now()}.${Math.random().toString(36).slice(2)}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function verifyAdminSessionToken(token) {
  const secret = sessionSecret();
  if (!secret || !token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [issuedAt, nonce, signature] = parts;
  const payload = `${issuedAt}.${nonce}`;
  const expected = sign(payload, secret);
  let signaturesMatch = false;
  try {
    signaturesMatch = timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {}
  const issued = Number(issuedAt);
  return signaturesMatch && Number.isFinite(issued) && Date.now() - issued >= 0 &&
    Date.now() - issued < MAX_AGE_SECONDS * 1000;
}

export function verifyAdminPassword(password) {
  const configured = process.env.ADMIN_PASSWORD;
  if (!configured || typeof password !== 'string') return false;
  const a = Buffer.from(password);
  const b = Buffer.from(configured);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function getAdminSessionFromRequest(req) {
  const cookie = req.headers.get('cookie') || '';
  const match = cookie.split(';').map((v) => v.trim()).find((v) => v.startsWith(`${ADMIN_COOKIE_NAME}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(match.indexOf('=') + 1));
}

export function isAdminRequest(req) {
  return verifyAdminSessionToken(getAdminSessionFromRequest(req));
}

