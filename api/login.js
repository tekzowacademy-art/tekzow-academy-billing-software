const { guard, body, getAuth, sha256, sign } = require('./_lib');

module.exports = guard(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { u, p, keep } = await body(req);
  const a = await getAuth();
  const ok = String(u || '').trim().toUpperCase() === a.user.toUpperCase() && sha256(p || '') === a.hash;
  if (!ok) { await new Promise(r => setTimeout(r, 700)); return res.status(401).json({ error: 'Incorrect username or password' }); }
  const days = keep ? 30 : 1;
  res.json({ token: sign({ u: a.user, v: a.hash.slice(0, 12), exp: Date.now() + days * 864e5 }), user: a.user });
});
