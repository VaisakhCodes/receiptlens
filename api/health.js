export default function health(_request, response) {
  response.statusCode = 200;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify({
    ok: true,
    service: 'receiptlens',
    timestamp: new Date().toISOString(),
  }));
}
