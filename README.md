# Tekzow Billing

Invoices, quotations, client database and dashboard for Tekzow. Installable on laptop and phone (PWA). Data is stored in Supabase and shared by all devices.

## Files
- `src/app.html` – app source (edit this), then run `python src/build.py` to rebuild `site/`
- `site/` – the web app Vercel serves
- `api/` – server functions (login, load/save data, change password)
- `dev-server.js` – run locally with `node dev-server.js` (reads `.env.local`)
- `Invoice templete (1).xlsx` – original Excel template

## Deploy on Vercel
1. Import this repo on vercel.com (Framework preset: **Other**, keep defaults – `vercel.json` sets the output folder).
2. Settings → Environment Variables → add (all environments):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_JWT_SECRET`
3. Redeploy. Check `https://<your-app>/api/health` shows `"database":true`.

Default login: username `TEKZOW` (change the password in Settings → Login).

Never commit `.env` / `.env.local` – they hold database keys. See `.env.example` for the names.
