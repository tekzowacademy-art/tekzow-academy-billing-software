// Reports whether the server has its database settings (no secrets are returned).
const { configured, sb, TABLE } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const out = { configured: configured(), database: false };
  if (out.configured) { try { await sb(`${TABLE}?select=id&limit=1`); out.database = true; } catch (e) { out.error = e.message.slice(0, 120); } }
  res.json(out);
};
