// Shared helpers for the Tekzow Academy Billing API (Vercel serverless functions).
// Files starting with "_" are not exposed as routes.
const crypto = require('crypto');

const URL_ = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
const SECRET = process.env.APP_SECRET || process.env.SUPABASE_JWT_SECRET || '';
const TABLE = 'tz_records';

// Default login (TEKZOW / RAJ007) until changed in Settings. Only the hash is stored.
const DEFAULT_AUTH = { user: 'TEKZOW', hash: 'a624319ec66719dd1c72fcebb0952f4c3cfa1f5a095b9bac0b19f4d319dc8284' };

const configured = () => !!(URL_ && KEY && SECRET);
const sha256 = t => crypto.createHash('sha256').update(String(t)).digest('hex');
const b64u = b => Buffer.from(b).toString('base64url');

async function sb(path, opts = {}) {
  const headers = { apikey: KEY, 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (KEY.startsWith('eyJ')) headers.Authorization = 'Bearer ' + KEY;
  const r = await fetch(`${URL_}/rest/v1/${path}`, { ...opts, headers });
  const text = await r.text();
  if (!r.ok) throw new Error(`Database error ${r.status}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

async function getAuth() {
  const rows = await sb(`${TABLE}?kind=eq.auth&id=eq.main&select=data`);
  return rows && rows[0] ? rows[0].data : DEFAULT_AUTH;
}
async function setAuth(a) {
  await sb(TABLE, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ kind: 'auth', id: 'main', data: a, updated_at: new Date().toISOString() }]) });
}

// Session token: payload.signature (HMAC). Tied to the password hash, so changing the password signs everyone out.
function sign(payload) {
  const p = b64u(JSON.stringify(payload));
  return p + '.' + crypto.createHmac('sha256', SECRET).update(p).digest('base64url');
}
function verify(token) {
  if (!token || !token.includes('.')) return null;
  const [p, s] = token.split('.');
  const exp = crypto.createHmac('sha256', SECRET).update(p).digest('base64url');
  if (s.length !== exp.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(exp))) return null;
  try { const d = JSON.parse(Buffer.from(p, 'base64url').toString()); return d.exp > Date.now() ? d : null; } catch { return null; }
}
async function requireUser(req, res) {
  const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const d = verify(tok);
  if (!d) { res.status(401).json({ error: 'Please sign in again.' }); return null; }
  const a = await getAuth();
  if (d.v !== a.hash.slice(0, 12)) { res.status(401).json({ error: 'Password was changed. Please sign in again.' }); return null; }
  return d;
}

async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = []; for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { return {}; }
}

function guard(handler) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!configured()) return res.status(503).json({ error: 'Database is not configured on the server.' });
    try { await handler(req, res); } catch (e) { res.status(500).json({ error: e.message }); }
  };
}

module.exports = { sb, TABLE, sha256, sign, verify, getAuth, setAuth, requireUser, body, guard, configured };
