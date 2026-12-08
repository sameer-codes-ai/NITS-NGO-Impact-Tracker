import type { NextFunction, Request, Response } from 'express';

export class RateLimit {
  private readonly clients = new Map<string, { count: number; until: number }>();
  private nextSweep = 0;

  constructor(private readonly limit: number, private readonly windowMs: number, private readonly capacity = 20_000) {}

  retryAfter(key: string, now = Date.now()) {
    if (now >= this.nextSweep) {
      for (const [id, entry] of this.clients) {
        if (entry.until <= now) this.clients.delete(id);
      }
      this.nextSweep = now + this.windowMs;
    }
    const entry = this.clients.get(key);
    if (!entry || entry.until <= now) {
      if (!entry && this.clients.size >= this.capacity) return Math.ceil(this.windowMs / 1000);
      this.clients.set(key, { count: 1, until: now + this.windowMs });
      return 0;
    }
    if (entry.count >= this.limit) return Math.ceil((entry.until - now) / 1000);
    entry.count++;
    return 0;
  }
}

export function apiRateLimit() {
  const general = new RateLimit(240, 60_000);
  const writes = new RateLimit(60, 60_000);
  const login = new RateLimit(10, 60_000);
  const register = new RateLimit(5, 300_000);
  const tracking = new RateLimit(30, 60_000);
  return (req: Request, res: Response, next: NextFunction) => {
    const path = req.path.toLowerCase().replace(/\/+$/, '');
    const key = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    const write = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    const specific = path === '/api/auth/login' ? login : path === '/api/auth/register' ? register
      : path.startsWith('/api/donations/track/') ? tracking : write ? writes : undefined;
    const wait = general.retryAfter(key) || specific?.retryAfter(key) || 0;
    if (wait) {
      res.setHeader('Retry-After', String(wait));
      res.status(429).json({ statusCode: 429, message: 'Too many requests. Try again shortly.' });
      return;
    }
    next();
  };
}
