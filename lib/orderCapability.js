import { createHmac, timingSafeEqual } from 'crypto';

function secret() {
  return process.env.ORDER_CAPABILITY_SECRET || process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
}

export function createOrderCapability(orderId) {
  const key = secret();
  if (!key) throw new Error('Order capability secret is not configured');
  const payload = `${orderId}.${Date.now()}`;
  return `${payload}.${createHmac('sha256', key).update(payload).digest('hex')}`;
}

export function verifyOrderCapability(orderId, capability) {
  const key = secret();
  if (!key || !capability) return false;
  const parts = capability.split('.');
  if (parts.length !== 3) return false;
  const [capOrderId, issuedAt, signature] = parts;
  if (capOrderId !== String(orderId)) return false;
  const payload = `${capOrderId}.${issuedAt}`;
  const expected = createHmac('sha256', key).update(payload).digest('hex');
  try {
    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return false;
  } catch {
    return false;
  }
  const issued = Number(issuedAt);
  return Number.isFinite(issued) && Date.now() - issued >= 0 && Date.now() - issued < 365 * 24 * 60 * 60 * 1000;
}
