"""Builds the deployable site into ../site (index.html with logos embedded + PWA files)."""
import base64, json, pathlib, shutil, time

src = pathlib.Path(__file__).parent
out = src.parent / "site"
out.mkdir(exist_ok=True)

b64 = lambda f: "data:image/png;base64," + base64.b64encode((src / f).read_bytes()).decode()
html = (src / "app.html").read_text(encoding="utf-8")
html = (html.replace("{{LOGO_LIGHT}}", b64("logo-light.png"))
            .replace("{{LOGO}}", b64("logo.png"))
            .replace("{{FAVICON}}", b64("favicon.png")))
(out / "index.html").write_text(html, encoding="utf-8")

for f in ["icon-192.png", "icon-512.png", "icon-maskable.png", "apple-touch-icon.png", "favicon.png", "letterhead.jpg"]:
    shutil.copy(src / f, out / f)

manifest = {
    "name": "Tekzow Academy Billing",
    "short_name": "Academy Billing",
    "description": "Invoices, quotations and clients for Tekzow Academy",
    "start_url": "./",
    "scope": "./",
    "display": "standalone",
    "orientation": "any",
    "background_color": "#0A165E",
    "theme_color": "#0A165E",
    "icons": [
        {"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
        {"src": "icon-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ],
}
(out / "manifest.webmanifest").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

# Service worker: network-first for the page (so updates show), cache fallback for offline use.
version = time.strftime("%Y%m%d%H%M%S")
sw = f"""const CACHE='tekzow-academy-billing-{version}';
const ASSETS=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png','favicon.png','letterhead.jpg'];
self.addEventListener('install',e=>{{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));self.skipWaiting();}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))));self.clients.claim();}});
self.addEventListener('fetch',e=>{{
  const r=e.request; if(r.method!=='GET') return;
  const url=new URL(r.url);
  if(url.origin===location.origin && url.pathname.startsWith('/api/')) return;
  if(url.origin!==location.origin){{ e.respondWith(caches.match(r).then(c=>c||fetch(r).then(res=>{{const cp=res.clone();caches.open(CACHE).then(ca=>ca.put(r,cp));return res;}}).catch(()=>c))); return; }}
  e.respondWith(fetch(new Request(r.url,{{cache:'no-cache',credentials:'same-origin'}})).then(res=>{{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res;}}).catch(()=>caches.match(r).then(c=>c||caches.match('index.html'))));
}});
"""
(out / "sw.js").write_text(sw, encoding="utf-8")
print("Built", out)
