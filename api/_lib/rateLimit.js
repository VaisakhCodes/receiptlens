import { isIP } from 'node:net';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
const MAX_CLIENTS = 10_000;
const clients = new Map();

export function rateLimit(request) {
  const forwarded = request.headers?.['x-forwarded-for'];
  const address = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0].trim();
  const ip = isIP(address) ? address : request.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const cutoff = now - WINDOW_MS;

  // Clients are ordered by their most recent accepted request.
  for (const [key, times] of clients) {
    if (times.at(-1) > cutoff) break;
    clients.delete(key);
  }

  const times = clients.get(ip) ?? [];
  while (times.length && times[0] <= cutoff) times.shift();
  if (times.length >= MAX_REQUESTS) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((times[0] - cutoff) / 1000),
    };
  }

  clients.delete(ip);
  if (clients.size >= MAX_CLIENTS) clients.delete(clients.keys().next().value);
  times.push(now);
  clients.set(ip, times);
  return { allowed: true, remaining: MAX_REQUESTS - times.length, retryAfterSeconds: 0 };
}

export function enforceRateLimit(request, response) {
  const { allowed, retryAfterSeconds } = rateLimit(request);
  if (!allowed) {
    response.statusCode = 429;
    response.setHeader('Retry-After', String(retryAfterSeconds));
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.end(JSON.stringify({ ok: false, error: 'Too many requests. Please try again later.' }));
  }
  return allowed;
}
