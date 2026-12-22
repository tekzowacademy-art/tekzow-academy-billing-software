// Local test server: serves site/ and the api/ functions like Vercel does.
// Reads database keys from .env.local (never committed). Run: node dev-server.js
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname;
const envFile = path.join(root, '.env.local');
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const i = l.indexOf('='); if (i > 0 && !l.trim().startsWith('#')) process.env[l.slice(0, i).trim()] ||= l.slice(i + 1).trim().replace(/^"|"$/g, '');
}
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const port = +process.env.PORT || 5173;

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) {
    const name = url.pathname.slice(5).replace(/[^a-z0-9_-]/gi, '');
    const file = path.join(root, 'api', name + '.js');
    if (!name || name.startsWith('_') || !fs.existsSync(file)) { res.writeHead(404); return res.end('{}'); }
    res.status = c => { res.statusCode = c; return res; };
    res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    req.query = Object.fromEntries(url.searchParams);
    try { await require(file)(req, res); } catch (e) { res.statusCode = 500; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^([\\/])+/, '');
  let f = path.join(root, 'site', p || 'index.html');
  if (!f.startsWith(path.join(root, 'site')) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'site', 'index.html');
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(f).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`Tekzow Academy Billing on http://localhost:${port}`));
