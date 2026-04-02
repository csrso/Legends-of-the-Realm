function createSocketRateLimiter() {
  const buckets = new Map();
  return function socketRateLimit(socket, event, limit = 10, windowMs = 2000) {
    const key = `${socket.id}:${event}`;
    const now = Date.now();
    const bucket = buckets.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > bucket.resetAt) { bucket.count = 0; bucket.resetAt = now + windowMs; }
    bucket.count += 1;
    buckets.set(key, bucket);
    return bucket.count <= limit;
  };
}
module.exports = { createSocketRateLimiter };
