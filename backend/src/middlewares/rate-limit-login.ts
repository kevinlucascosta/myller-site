import type { Request, Response, NextFunction } from 'express';

type Entry = { count: number; resetAt: number };

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 10;
const store = new Map<string, Entry>();

function getClientIp(req: Request): string {
  // Prefer Express-resolved IP (honors trust proxy configured by the app/Vercel).
  // Avoid trusting raw forwarded headers directly in application code.
  const ip = (req.ip || '').trim();
  if (ip) return ip;
  const remote = (req.socket.remoteAddress || '').trim();
  return remote || 'unknown';
}

export function loginRateLimit(req: Request, res: Response, next: NextFunction): void {
  const now = Date.now();
  const ip = getClientIp(req);
  const key = `login:${ip}`;
  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    next();
    return;
  }
  if (existing.count >= MAX_ATTEMPTS) {
    const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfter));
    res.status(429).json({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many login attempts. Please try again later.' },
    });
    return;
  }
  existing.count += 1;
  next();
}

export function _resetLoginRateLimitForTests(): void {
  store.clear();
}
