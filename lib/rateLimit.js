const buckets = new Map();

export function rateLimit(req, { keyPrefix = 'default', limit = 10, windowMs = 60_000 } = {}) {
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = (forwarded?.split(',')[0] || req.headers.get('x-real-ip') || 'unknown').trim();
  const key = `${keyPrefix}:${ip}`;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }
  bucket.count += 1;
  return { allowed: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count) };
}
