const http = require('http');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 10000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const COSMIC = 'https://petsimulatorvalues.com/values.php';

function send(res, status, type, body) {
  res.writeHead(status, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*' });
  res.end(body);
}

async function cosmicPage(url) {
  const category = url.searchParams.get('category') || 'Huges';
  const search = url.searchParams.get('search') || '';
  const page = Math.max(1, Math.min(154, Number(url.searchParams.get('page') || 1)));
  const allowed = new Set(['all','Gargantuans','Titanics','Huges','Exclusives','Clans','Misc','Eggs','Signatures']);
  const target = new URL(COSMIC);
  target.searchParams.set('category', allowed.has(category) ? category : 'Huges');
  if (search) target.searchParams.set('search', search.slice(0, 80));
  if (page > 1) target.searchParams.set('page', String(page));
  const response = await fetch(target, { headers: { 'User-Agent': 'PetStock/1.0 (fan-made virtual market)', 'Accept': 'text/html' }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Cosmic Values returned ${response.status}`);
  return await response.text();
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/health') return send(res, 200, 'application/json', JSON.stringify({ ok: true, app: 'PetStock' }));
  if (url.pathname === '/api/cosmic') {
    try {
      const html = await cosmicPage(url);
      return send(res, 200, 'text/html; charset=utf-8', html);
    } catch (e) {
      return send(res, 502, 'application/json', JSON.stringify({ error: 'Could not load Cosmic Values right now.', detail: e.message }));
    }
  }
  const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  const filePath = path.resolve(PUBLIC_DIR, '.' + pathname);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== path.join(PUBLIC_DIR, 'index.html')) return send(res, 403, 'text/plain', 'Forbidden');
  fs.readFile(filePath, (err, data) => {
    if (err) return send(res, 404, 'text/plain', 'Not found');
    const ext = path.extname(filePath).toLowerCase();
    const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml' };
    send(res, 200, types[ext] || 'application/octet-stream', data);
  });
});
server.listen(PORT, '0.0.0.0', () => console.log(`PetStock listening on port ${PORT}`));
