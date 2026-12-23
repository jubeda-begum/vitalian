/**
 * Tiny per-user rate limiter for AI routes (LLM calls cost money).
 * In-memory, so it resets on restart and is per-process. Fine for a single
 * server; swap for Redis / express-rate-limit if you scale out.
 */
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS = Number(process.env.AI_RATE_LIMIT || 30);

const hits = new Map(); // userId -> [timestamps]

export const aiRateLimit = (req, res, next) => {
  const key = String(req.user?.id || req.ip);
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS);

  if (recent.length >= MAX_REQUESTS) {
    const retryAfter = Math.ceil((WINDOW_MS - (now - recent[0])) / 1000);
    res.set("Retry-After", String(retryAfter));
    return res.status(429).json({
      message: `You've used a lot of AI requests. Try again in ${Math.ceil(retryAfter / 60)} min.`,
    });
  }

  recent.push(now);
  hits.set(key, recent);
  next();
};
