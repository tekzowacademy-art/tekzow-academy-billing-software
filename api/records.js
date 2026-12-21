// GET  -> all records (settings, clients, invoices, quotations)
// POST -> { upserts:[{kind,id,data}], deletes:[{kind,id}] }
const { guard, body, requireUser, sb, TABLE } = require('./_lib');

const KINDS = new Set(['settings', 'client', 'invoice', 'quotation']);
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

module.exports = guard(async (req, res) => {
  if (!(await requireUser(req, res))) return;

  if (req.method === 'GET') {
    const rows = await sb(`${TABLE}?kind=neq.auth&select=kind,id,data,updated_at&order=updated_at.asc`);
    return res.json({ rows, now: new Date().toISOString() });
  }

  if (req.method === 'POST') {
    const { upserts = [], deletes = [] } = await body(req);
    const now = new Date().toISOString();
    const ups = upserts.filter(r => KINDS.has(r.kind) && SAFE_ID.test(r.id) && r.data && typeof r.data === 'object')
      .map(r => ({ kind: r.kind, id: r.id, data: r.data, updated_at: now }));
    if (ups.length) await sb(TABLE, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(ups) });
    for (const d of deletes) {
      if (!KINDS.has(d.kind) || !SAFE_ID.test(d.id) || d.kind === 'settings') continue;
      await sb(`${TABLE}?kind=eq.${d.kind}&id=eq.${d.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    }
    return res.json({ ok: true, saved: ups.length, deleted: deletes.length, now });
  }

  res.status(405).json({ error: 'GET or POST only' });
});
