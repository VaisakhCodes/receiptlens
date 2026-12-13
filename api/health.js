import { enforceRateLimit } from './_lib/rateLimit.js';

export default function health(request, response) {
  if (!enforceRateLimit(request, response)) return;

  response.statusCode = 200;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify({
    ok: true,
    service: 'receiptlens',
    timestamp: new Date().toISOString(),
  }));
}
