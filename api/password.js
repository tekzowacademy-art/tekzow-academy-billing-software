// POST { current, user, password } -> change login. Signs out other devices.
const { guard, body, requireUser, getAuth, setAuth, sha256, sign } = require('./_lib');

module.exports = guard(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!(await requireUser(req, res))) return;
  const { current, user, password } = await body(req);
  const a = await getAuth();
  if (sha256(current || '') !== a.hash) return res.status(400).json({ error: 'Current password is incorrect.' });
  if (!String(user || '').trim()) return res.status(400).json({ error: 'Enter a username.' });
  if (String(password || '').length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  const next = { user: String(user).trim(), hash: sha256(password) };
  await setAuth(next);
  res.json({ ok: true, user: next.user, token: sign({ u: next.user, v: next.hash.slice(0, 12), exp: Date.now() + 30 * 864e5 }) });
});
